import { asset } from '@/lib/assets'
import type { Track } from './types'

/** Built-in content from the Figma prototype, used when Supabase is not configured or unreachable. */
export const fallbackTracks: Track[] = [
  {
    id: 'demo-prelude-in-white',
    title: '白序/Prelude in White',
    description:
      '《白序》是一首融合极简主义与古典风格的作品。音乐试图构想一个在白色中展开的世界：白色并非空无，而是万物尚未显现的颜色，蕴藏着尚未苏醒的生命。作品以克制、清透的音乐语言，描绘冬日初序时天地渐远、万物闭藏的自然意境，在静谧与留白之间，聆听雪意初生的诗意。',
    audioUrl: asset('listening-demo.mp3'),
    durationSec: 90,
    solarTerm: '小寒',
    claimStatus: 'available',
    musicianName: '张琪儿 Qier Zhang',
    musicianBio:
      '张琪儿是来自成都的多元艺术家、青年作曲家，毕业于星海音乐学院。其创作领域横跨交响、电子及影视游戏音乐；她的作品融合古典底蕴与当代青年文化审美，以自由、怪诞、俏皮且富有童话戏剧性的艺术语言，构建具有个人特质的叙事表达。作为音乐制作人，曾参与《黑神话：悟空》《异人之下》《洛克王国·世界》等游戏配乐项目，并为国际时尚珠宝品牌 Tinkiu 创作宣传片音乐。同时活跃于电子音乐与时尚领域，以 DJ、乐手等身份参与艺术节及现场演出。',
    audioNote: '当前播放源为示例音频，非《白序》原曲',
  },
]
