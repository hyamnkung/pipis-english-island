import React, { useState, useEffect, useRef } from 'react';
import {
  Download,
  Pause,
  Play,
  Trash2,
  CheckCircle2,
  Wifi,
  WifiOff,
  HardDrive,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  OfflineUnitPack,
  PackStatus,
  AppShellStatus,
  StoragePersistenceStatus,
  loadUnitPacks,
  inspectPackStatus,
  inspectAppShellStatus,
  inspectStoragePersistence,
  requestStoragePersistence,
  ensureAppShellCached,
  downloadPackResumable,
  deletePackCache,
  clearAllOfflineAudio,
} from '../engine/offlinePackManager';

interface OfflinePacksPanelProps {
  allowDestructive?: boolean;
}

export const OfflinePacksPanel: React.FC<OfflinePacksPanelProps> = ({
  allowDestructive = true,
}) => {
  const [packs, setPacks] = useState<OfflineUnitPack[]>([]);
  const [statuses, setStatuses] = useState<Record<string, PackStatus>>({});
  const [shellStatus, setShellStatus] = useState<AppShellStatus | null>(null);
  const [storageStatus, setStorageStatus] = useState<StoragePersistenceStatus | null>(null);
  const [cachingShell, setCachingShell] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [queueRunning, setQueueRunning] = useState(false);
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const abortRef = useRef<AbortController | null>(null);
  const stopQueueRef = useRef(false);

  const refreshAllStatuses = async (list: OfflineUnitPack[]) => {
    const [shell, storage, entries] = await Promise.all([
      inspectAppShellStatus(),
      inspectStoragePersistence(),
      Promise.all(list.map(async (p) => [p.id, await inspectPackStatus(p)] as const)),
    ]);
    setShellStatus(shell);
    setStorageStatus(storage);
    setStatuses(Object.fromEntries(entries));
  };

  useEffect(() => {
    loadUnitPacks().then((list) => {
      setPacks(list);
      refreshAllStatuses(list);
    });
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      stopQueueRef.current = true;
      abortRef.current?.abort();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handlePause = () => {
    stopQueueRef.current = true;
    abortRef.current?.abort();
    abortRef.current = null;
    setDownloadingId(null);
    setQueueRunning(false);
  };

  const handleDownloadSingle = async (pack: OfflineUnitPack) => {
    if (downloadingId) handlePause();
    stopQueueRef.current = false;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setDownloadingId(pack.id);

    await downloadPackResumable(pack, ctrl.signal, (st) => {
      setStatuses((prev) => ({ ...prev, [pack.id]: st }));
    });

    if (abortRef.current === ctrl) {
      abortRef.current = null;
      setDownloadingId(null);
    }
  };

  const handleEnsureShell = async () => {
    setCachingShell(true);
    const st = await ensureAppShellCached();
    setShellStatus(st);
    setCachingShell(false);
  };

  const handleRequestPersist = async () => {
    const st = await requestStoragePersistence();
    setStorageStatus(st);
  };

  const handleDownloadAll = async () => {
    if (queueRunning) {
      handlePause();
      return;
    }
    stopQueueRef.current = false;
    setQueueRunning(true);

    // Request persistent browser storage so iPad Safari won't evict offline packs!
    const stPersist = await requestStoragePersistence();
    setStorageStatus(stPersist);

    // Ensure App Shell is cached first so the app opens completely offline!
    if (!shellStatus?.ready) {
      const sh = await ensureAppShellCached();
      setShellStatus(sh);
    }

    for (const pack of packs) {
      if (stopQueueRef.current) break;
      const cur = statuses[pack.id];
      if (cur?.complete) continue;

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setDownloadingId(pack.id);

      await downloadPackResumable(pack, ctrl.signal, (st) => {
        setStatuses((prev) => ({ ...prev, [pack.id]: st }));
      });
    }

    abortRef.current = null;
    setDownloadingId(null);
    setQueueRunning(false);
    setStorageStatus(await inspectStoragePersistence());
  };

  const handleDeletePack = async (pack: OfflineUnitPack) => {
    if (downloadingId === pack.id) handlePause();
    await deletePackCache(pack);
    const st = await inspectPackStatus(pack);
    setStatuses((prev) => ({ ...prev, [pack.id]: st }));
  };

  const handleClearAll = async () => {
    if (!window.confirm('确定要清空所有已下载的离线语音包吗？（清空后仍可随时重新分包下载）')) return;
    handlePause();
    await clearAllOfflineAudio();
    await refreshAllStatuses(packs);
  };

  const completedPacks = packs.filter((p) => statuses[p.id]?.complete).length;
  const partialPacks = packs.filter((p) => {
    const st = statuses[p.id];
    return st && st.downloaded > 0 && !st.complete;
  }).length;
  const totalFiles = packs.reduce((sum, p) => sum + (statuses[p.id]?.total ?? p.files.length), 0);
  const downloadedFiles = packs.reduce((sum, p) => sum + (statuses[p.id]?.downloaded ?? 0), 0);
  const overallPct = totalFiles > 0 ? Math.round((downloadedFiles / totalFiles) * 100) : 0;
  const allPacksDone = packs.length > 0 && completedPacks === packs.length;
  const fullyOfflineReady = allPacksDone && Boolean(shellStatus?.ready);
  const cachedMB = packs
    .reduce((sum, p) => {
      const st = statuses[p.id];
      if (!st || st.total === 0) return sum;
      return sum + (p.sizeMB * st.downloaded) / st.total;
    }, 0)
    .toFixed(1);
  const totalMB = packs.reduce((sum, p) => sum + p.sizeMB, 0).toFixed(1);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Global All-In-One Offline Readiness Verdict Card */}
      <div
        className={`rounded-3xl border-2 p-5 shadow-sm ${
          fullyOfflineReady
            ? 'border-[#81C784] bg-[#E8F5E9]'
            : 'border-[#FFE082] bg-[#FFFDF2]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {fullyOfflineReady ? (
              <CheckCircle2 className="h-9 w-9 flex-shrink-0 text-[#2E7D32]" />
            ) : (
              <AlertCircle className="h-9 w-9 flex-shrink-0 text-[#F57C00]" />
            )}
            <div>
              <div
                className={`text-lg font-black ${
                  fullyOfflineReady ? 'text-[#1B5E20]' : 'text-[#E65100]'
                }`}
              >
                {fullyOfflineReady
                  ? '全部离线资源已下载完成，可完全断网运行！'
                  : allPacksDone
                  ? '语音小包已全部完成，点击下方补齐应用核心壳即可 100% 离线'
                  : `离线资源尚未全部下载完成（总进度 ${overallPct}%）`}
              </div>
              <div className="mt-0.5 text-xs font-bold text-[#5C544B]">
                音频文件：{downloadedFiles} / {totalFiles} 条 · 已完成 {completedPacks}/{packs.length} 个小包
                {partialPacks > 0 ? ` · ${partialPacks} 个小包已保存断点可续传` : ''}
              </div>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-black ${
              online ? 'bg-white text-[#2E7D32] shadow-xs' : 'bg-[#FFEBEE] text-[#C62828]'
            }`}
          >
            {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {online ? '网络在线' : '当前离线模式'}
          </span>
        </div>

        {/* Overall Progress Bar */}
        <div className="mt-3.5 h-3 w-full overflow-hidden rounded-full bg-white/80 shadow-inner">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${overallPct}%`,
              backgroundColor: fullyOfflineReady ? '#43A047' : '#FF8A65',
            }}
          />
        </div>

        {/* Layer 1: App Shell / Service Worker Status Row */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/85 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-bold text-[#3E3A35]">
            <HardDrive className="h-4 w-4 text-[#4FC3F7]" />
            <span>
              应用核心程序壳（HTML/JS/CSS/图标）：
              {shellStatus
                ? `${shellStatus.cachedAssets}/${shellStatus.requiredAssets} 项已缓存 · 离线引擎 ${
                    shellStatus.swActive ? '已激活 ✓' : '待激活'
                  }`
                : '检测中...'}
            </span>
          </div>
          {!shellStatus?.ready && (
            <button
              type="button"
              disabled={!online || cachingShell}
              onClick={handleEnsureShell}
              className="jelly-btn flex items-center gap-1 rounded-full bg-[#4FC3F7] px-3 py-1 text-xs font-black text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${cachingShell ? 'animate-spin' : ''}`} />
              补齐核心缓存
            </button>
          )}
        </div>

        {/* Layer 2: Browser Persistent Storage & Quota Estimate (iPad Safari eviction protection) */}
        {storageStatus && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/85 px-4 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-bold text-[#3E3A35]">
              <span>{storageStatus.persisted ? '🔒' : '🛡️'}</span>
              <span>
                离线存储保护：{storageStatus.persisted ? '已受持久化保护 ✓' : '标准缓存（建议添加到主屏幕防系统清理）'}
              </span>
              {storageStatus.usageMB !== null && storageStatus.quotaMB !== null && (
                <span className="text-[#7A7267]">
                  · 已用 {storageStatus.usageMB} MB / 配额 {storageStatus.quotaMB} MB
                </span>
              )}
              {storageStatus.lowSpaceWarning && (
                <span className="rounded-full bg-[#FFEBEE] px-2.5 py-0.5 text-[#C62828]">
                  ⚠️ 设备剩余可用配额偏低（约 {storageStatus.remainingMB} MB）
                </span>
              )}
            </div>
            {storageStatus.supported && !storageStatus.persisted && (
              <button
                type="button"
                onClick={handleRequestPersist}
                className="jelly-btn rounded-full bg-[#FFF3E0] px-3 py-1 text-xs font-black text-[#E65100]"
              >
                申请持久化保护
              </button>
            )}
          </div>
        )}

        {/* Honest Offline Capability Matrix */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div className="rounded-xl bg-white/80 p-2.5">
            <div className="font-black text-[#2E7D32]">
              {shellStatus?.ready ? '✓ 应用离线启动' : '⏳ 应用离线启动'}
            </div>
            <div className="mt-0.5 text-[11px] text-[#6E655B]">添加到 iPad 主屏幕后断网可打开</div>
          </div>
          <div className="rounded-xl bg-white/80 p-2.5">
            <div className="font-black text-[#2E7D32]">
              {allPacksDone ? '✓ 课程语音与游戏' : `⏳ 课程语音 (${completedPacks}/${packs.length})`}
            </div>
            <div className="mt-0.5 text-[11px] text-[#6E655B]">已下载小包可完全离线播放</div>
          </div>
          <div className="rounded-xl bg-white/80 p-2.5">
            <div className="font-black text-[#2E7D32]">✓ 宝贝原声录音</div>
            <div className="mt-0.5 text-[11px] text-[#6E655B]">存于本机 IndexedDB，断网可录可听</div>
          </div>
          <div className="rounded-xl bg-white/80 p-2.5">
            <div className="font-black text-[#E65100]">ℹ 单词语音识别(ASR)</div>
            <div className="mt-0.5 text-[11px] text-[#6E655B]">多数设备需联网；断网时自动切本地音量检测</div>
          </div>
        </div>
      </div>

      {/* Summary & Batch Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-5 shadow-sm">
        <div>
          <div className="text-base font-black">
            分包语音下载管理（{cachedMB} MB / {totalMB} MB）
          </div>
          <div className="text-xs font-bold text-[#7A7267]">
            共 25 个独立小包（每包约 1.2～1.5 MB），支持按文件断点续传（已缓存音频自动跳过）
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {queueRunning || downloadingId ? (
            <button
              type="button"
              onClick={handlePause}
              className="jelly-btn flex items-center gap-2 rounded-2xl bg-[#FFB74D] px-5 py-2.5 text-sm font-black text-white shadow"
            >
              <Pause className="h-4 w-4 fill-current" />
              暂停下载（保留断点）
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={!online || completedPacks === packs.length}
              className="jelly-btn flex items-center gap-2 rounded-2xl bg-[#4FC3F7] px-5 py-2.5 text-sm font-black text-white shadow disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {completedPacks > 0 && completedPacks < packs.length
                ? '继续下载剩余小包'
                : completedPacks === packs.length
                ? '全部小包已离线 ✓'
                : '一键分包下载全部'}
            </button>
          )}

          {allowDestructive && (
            <button
              type="button"
              onClick={handleClearAll}
              className="jelly-btn flex items-center gap-1.5 rounded-2xl bg-[#FFEBEE] px-4 py-2.5 text-sm font-black text-[#D32F2F]"
            >
              <Trash2 className="h-4 w-4" />
              清空缓存
            </button>
          )}
        </div>
      </div>

      {/* 25 Chunked Small Packs List */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {packs.map((pack) => {
          const st = statuses[pack.id] || { downloaded: 0, total: pack.files.length, complete: false };
          const pct = st.total > 0 ? Math.round((st.downloaded / st.total) * 100) : 0;
          const isDownloading = downloadingId === pack.id;
          const isPartial = st.downloaded > 0 && !st.complete;

          return (
            <div
              key={pack.id}
              className={`flex flex-col justify-between rounded-3xl bg-white p-4 shadow-sm ${
                isDownloading ? 'ring-2 ring-[#4FC3F7]' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-[#FAF6EE] text-2xl">
                    {pack.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-black">{pack.title}</div>
                    <div className="text-xs text-[#7A7267]">
                      {pack.titleZh} · {pack.sizeMB} MB ({st.downloaded}/{st.total})
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {st.complete ? (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-3 py-1 text-xs font-black text-[#2E7D32]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        已离线
                      </span>
                      {allowDestructive && (
                        <button
                          type="button"
                          onClick={() => handleDeletePack(pack)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F2EC] text-[#7A7267] hover:bg-[#FFEBEE] hover:text-[#D32F2F]"
                          title="删除该离线小包"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </>
                  ) : isDownloading ? (
                    <button
                      type="button"
                      onClick={handlePause}
                      className="jelly-btn flex items-center gap-1 rounded-full bg-[#FFB74D] px-3.5 py-1.5 text-xs font-black text-white"
                    >
                      <Pause className="h-3.5 w-3.5 fill-current" />
                      暂停
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!online}
                      onClick={() => handleDownloadSingle(pack)}
                      className="jelly-btn flex items-center gap-1 rounded-full bg-[#4FC3F7] px-3.5 py-1.5 text-xs font-black text-white disabled:opacity-45"
                    >
                      {isPartial ? (
                        <>
                          <Play className="h-3.5 w-3.5 fill-current" />
                          继续 ({pct}%)
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5" />
                          下载
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Per-pack resumable progress bar */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFEAE2]">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: st.complete ? '#66BB6A' : '#4FC3F7',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
