import { CurriculumUnit, VocabItem } from './curriculum';

export type VolumeGameVariant = 'blanket' | 'balloon' | 'grow' | 'race';

export interface UnitVolumeGameConfig {
  variant: VolumeGameVariant;
  badgeEmoji: string;
  softWord: VocabItem;
  loudWord: VocabItem;
  softGoalLabel: string;
  loudGoalLabel: string;
  softPrompt: string;
  loudPrompt: string;
  softPraise: string;
  loudPraise: string;
}

// Only units where Quiet vs. Loud has 100% authentic semantic meaning get Volume Play!
// Every single prompt and praise line is hand-authored and pedagogically verified.
export function getVolumeGameConfig(unit: CurriculumUnit): UnitVolumeGameConfig | null {
  const byId = (id: string) => unit.words.find((w) => w.id === id) || unit.words[0];

  switch (unit.id) {
    case 'u1-hello': {
      const moon = byId('moon');
      const sun = byId('sun');
      return {
        variant: 'blanket',
        badgeEmoji: '🌙',
        softWord: moon,
        loudWord: sun,
        softGoalLabel: 'Whisper “moon”',
        loudGoalLabel: 'Shout “sun!”',
        softPrompt: 'Shhh! Be quiet! Say moon softly!',
        loudPrompt: 'Now be loud! Shout sun!',
        softPraise: 'Shhh! Good night, moon!',
        loudPraise: 'Good morning, sun! Wake up!',
      };
    }
    case 'u4-farm': {
      const sheep = byId('sheep');
      const cow = byId('cow');
      return {
        variant: 'race',
        badgeEmoji: '🏁',
        softWord: sheep,
        loudWord: cow,
        softGoalLabel: 'Quiet “sheep”',
        loudGoalLabel: 'Loud “cow!”',
        softPrompt: 'Shhh! Say sheep softly to walk across the bridge!',
        loudPrompt: 'Now shout cow to run to the barn!',
        softPraise: 'Great! Little sheep crossed the bridge!',
        loudPraise: 'Moo! Big cow won the race!',
      };
    }
    case 'u11-weather': {
      const windy = byId('windy');
      const sunny = byId('sunny');
      return {
        variant: 'balloon',
        badgeEmoji: '🎈',
        softWord: windy,
        loudWord: sunny,
        softGoalLabel: 'Gentle “windy”',
        loudGoalLabel: 'Bright “sunny!”',
        softPrompt: 'Whisper windy softly to float the cloud!',
        loudPrompt: 'Now shout sunny to bring out the big sun!',
        softPraise: 'Whoosh! Gentle breeze floated up!',
        loudPraise: 'Hooray! Bright sunny sky!',
      };
    }
    case 'u13-zoo': {
      const panda = byId('panda');
      const lion = byId('lion');
      return {
        variant: 'blanket',
        badgeEmoji: '🌙',
        softWord: panda,
        loudWord: lion,
        softGoalLabel: 'Whisper “panda”',
        loudGoalLabel: 'Roar “lion!”',
        softPrompt: 'Shhh! Whisper panda softly so panda can rest!',
        loudPrompt: 'Now roar loud and say lion!',
        softPraise: 'Shhh! Sleepy panda is cozy!',
        loudPraise: 'Roar! Big lion jumped up!',
      };
    }
    case 'u16-feelings': {
      const sleepy = byId('sleepy');
      const happy = byId('happy');
      return {
        variant: 'blanket',
        badgeEmoji: '🌙',
        softWord: sleepy,
        loudWord: happy,
        softGoalLabel: 'Whisper “sleepy”',
        loudGoalLabel: 'Cheer “happy!”',
        softPrompt: 'Shhh! Say sleepy softly!',
        loudPrompt: 'Now cheer loud and say happy!',
        softPraise: 'Shhh! Pipi is sleepy and cozy!',
        loudPraise: 'Yay! Pipi is so happy!',
      };
    }
    case 'u21-park': {
      const dog = byId('dog');
      const drum = byId('drum');
      return {
        variant: 'race',
        badgeEmoji: '🏁',
        softWord: dog,
        loudWord: drum,
        softGoalLabel: 'Quiet “dog”',
        loudGoalLabel: 'Loud “drum!”',
        softPrompt: 'Shhh! Say dog softly to tiptoe across the bridge!',
        loudPrompt: 'Now shout drum to zoom to the finish line!',
        softPraise: 'Great! Quiet little dog crossed the bridge!',
        loudPraise: 'Boom boom! Loud drum wins the race!',
      };
    }
    case 'u22-ocean': {
      const turtle = byId('turtle');
      const whale = byId('whale');
      return {
        variant: 'race',
        badgeEmoji: '🏁',
        softWord: turtle,
        loudWord: whale,
        softGoalLabel: 'Slow “turtle”',
        loudGoalLabel: 'Splash “whale!”',
        softPrompt: 'Shhh! Say turtle softly to swim slowly!',
        loudPrompt: 'Now shout whale to splash fast to the finish!',
        softPraise: 'Great! Gentle turtle swam across!',
        loudPraise: 'Splash! Big blue whale wins!',
      };
    }
    case 'u23-space': {
      const planet = byId('planet');
      const rocket = byId('rocket');
      return {
        variant: 'balloon',
        badgeEmoji: '🚀',
        softWord: planet,
        loudWord: rocket,
        softGoalLabel: 'Float “planet”',
        loudGoalLabel: 'Blast Off “rocket!”',
        softPrompt: 'Whisper planet softly to float in space!',
        loudPrompt: 'Now shout rocket to blast off!',
        softPraise: 'Wow! Planet floated up gently!',
        loudPraise: 'Blast off! Rocket zoomed away!',
      };
    }
    default:
      return null;
  }
}
