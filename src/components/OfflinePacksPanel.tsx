import React, { useState, useEffect, useRef } from 'react';
import { Download, Pause, Play, Trash2, CheckCircle2, Wifi, WifiOff, HardDrive } from 'lucide-react';
import {
  OfflineUnitPack,
  PackStatus,
  loadUnitPacks,
  inspectPackStatus,
  downloadPackResumable,
  deletePackCache,
  clearAllOfflineAudio,
} from '../engine/offlinePackManager';

export const OfflinePacksPanel: React.FC = () => {
  const [packs, setPacks] = useState<OfflineUnitPack[]>([]);
  const [statuses, setStatuses] = useState<Record<string, PackStatus>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [queueRunning, setQueueRunning] = useState(false);
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const abortRef = useRef<AbortController | null>(null);
  const stopQueueRef = useRef(false);

  const refreshAllStatuses = async (list: OfflineUnitPack[]) => {
    const entries = await Promise.all(
      list.map(async (p) => [p.id, await inspectPackStatus(p)] as const)
    );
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

  const handleDownloadAll = async () => {
    if (queueRunning) {
      handlePause();
      return;
    }
    stopQueueRef.current = false;
    setQueueRunning(true);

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
      {/* iPad Safari PWA Offline Guide Banner */}
      <div className="rounded-3xl border-2 border-[#B3E5FC] bg-[#E8F6FD] p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-base font-black text-[#0277BD]">
            <HardDrive className="h-5 w-5" />
            <span>📱 iPad Safari 主屏幕离线练习指南</span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${
              online ? 'bg-[#E8F5E9] text-[#2E7D32]' : 'bg-[#FFEBEE] text-[#C62828]'
            }`}
          >
            {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {online ? '在线中' : '已进入离线模式'}
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#37474F]">
          1. 在 iPad Safari 打开本站 HTTPS 地址 → 点击右上角<strong>「分享」→「添加到主屏幕」</strong>。<br />
          2. 在此处按需下载下方<strong>独立小包（每包约 1.2～1.5 MB）</strong>；下载支持<strong>随时暂停与断点续传</strong>（断网或关闭页面后再点下载，会自动跳过已缓存文件继续下载）。<br />
          3. 下载完成后，即可在飞机、车内或无 Wi-Fi 环境下直接从主屏幕全屏离线练习！
        </p>
      </div>

      {/* Summary & Batch Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-5 shadow-sm">
        <div>
          <div className="text-lg font-black">
            离线语音包进度：{completedPacks} / {packs.length} 小包已完成
          </div>
          <div className="text-xs font-bold text-[#7A7267]">
            已缓存约 {cachedMB} MB / 共 {totalMB} MB（分 25 个独立小包，支持断点续传）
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

          <button
            type="button"
            onClick={handleClearAll}
            className="jelly-btn flex items-center gap-1.5 rounded-2xl bg-[#FFEBEE] px-4 py-2.5 text-sm font-black text-[#D32F2F]"
          >
            <Trash2 className="h-4 w-4" />
            清空缓存
          </button>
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
                      <button
                        type="button"
                        onClick={() => handleDeletePack(pack)}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F2EC] text-[#7A7267] hover:bg-[#FFEBEE] hover:text-[#D32F2F]"
                        title="删除该离线小包"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
