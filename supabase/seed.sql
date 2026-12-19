-- 示例数据：Figma 原型中的《白序》。执行迁移后可在 SQL Editor 中运行一次。
-- audio_path 指向 Storage `audio` bucket 中的文件名，请在后台上传真实音频后修改。

with m as (
  insert into public.musicians (name, bio)
  values (
    '张琪儿 Qier Zhang',
    '张琪儿是来自成都的多元艺术家、青年作曲家，毕业于星海音乐学院。其创作领域横跨交响、电子及影视游戏音乐；她的作品融合古典底蕴与当代青年文化审美，以自由、怪诞、俏皮且富有童话戏剧性的艺术语言，构建具有个人特质的叙事表达。作为音乐制作人，曾参与《黑神话：悟空》《异人之下》《洛克王国·世界》等游戏配乐项目，并为国际时尚珠宝品牌 Tinkiu 创作宣传片音乐。同时活跃于电子音乐与时尚领域，以 DJ、乐手等身份参与艺术节及现场演出。'
  )
  returning id
)
insert into public.tracks (musician_id, title, description, audio_path, duration_sec, solar_term, published_at, sort_order)
select
  m.id,
  '白序/Prelude in White',
  '《白序》是一首融合极简主义与古典风格的作品。音乐试图构想一个在白色中展开的世界：白色并非空无，而是万物尚未显现的颜色，蕴藏着尚未苏醒的生命。作品以克制、清透的音乐语言，描绘冬日初序时天地渐远、万物闭藏的自然意境，在静谧与留白之间，聆听雪意初生的诗意。',
  'prelude-in-white.mp3',
  90,
  '小寒',
  now(),
  1
from m;
