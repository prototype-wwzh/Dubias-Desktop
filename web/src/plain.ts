import type { Locale } from '@/i18n'

/**
 * 桌面版新增的“大白话”注解与新手指引文案。
 * 简/繁中文界面分别使用简体与繁体中文，其余语言使用英文；原有界面文案仍走 `i18n/messages` 的六语目录。
 * 这里只放面向普通用户的解释性文字，不参与任何功能逻辑。
 */
export interface PlainText {
  /** 顶栏“新手指引”按钮 */
  guideButton: string
  guideTitle: string
  guideIntro: string
  guideSteps: { title: string; lines: string[] }[]
  guideFootnote: string
  guideStart: string
  /** 检测页顶部的“怎么用”一行 */
  howToManual: string
  howToApi: string
  /** 结果面板的“大白话”解读，{name} 为最接近的型号 */
  resultReading: string
  /** 高级设置里“接口协议”的小字说明 */
  protocolHint: string
}

const zh: PlainText = {
  guideButton: '新手指引',
  guideTitle: '新手指引',
  guideIntro: '花 30 秒看完下面三步，就知道怎么用了。',
  guideSteps: [
    {
      title: '它能帮你做什么',
      lines: [
        '每个 AI 模型“随手”写数字都有自己的习惯，就像笔迹一样。让它凭第一反应列出约 300 个数字，再和内置的 {count} 个型号逐一比对，就能看出它最像谁。',
        '最常见的用途：核对某个 API 或中转站给你的，是不是它宣称的那个模型。',
      ],
    },
    {
      title: '两种用法，选一种就行',
      lines: [
        '手动：点「复制」把题目发给任意聊天模型，等它答完，把整段回答粘贴回框里，再点「验证」。不用填任何配置，适合偶尔测一次。',
        'API：切到「API」，填好接口地址、API Key 和模型，点「开始取样」。应用会自动问完三道题并给出结果。',
      ],
    },
    {
      title: '怎么看结果',
      lines: [
        '结果会给出最接近的型号和「置信度」——数字越大，越有把握。',
        '它只在参考库的 {count} 个型号里比较，没收录的模型不会出现在结果里，所以别把一次结果当成唯一证据；换一组题多测几次会更可靠。',
      ],
    },
  ],
  guideFootnote: '忘了也没关系：随时点右上角的「新手指引」就能再看。',
  guideStart: '开始使用',
  howToManual: '怎么用：① 点卡片上的「复制」，把题目发给任意聊天模型 ② 等它答完，把整段回答粘贴到下方 ③ 至少填 1 条（建议 3 条）后点「验证」',
  howToApi: '怎么用：填好接口地址、API Key 和模型，点「开始取样」——应用会自动问完 3 道题并把结果算好',
  resultReading: '大白话：这批回答最像「{name}」写的。置信度表示它有多大把握——数值越高越确定；结论仅供参考，建议换一组题再测一次确认。',
  protocolHint: '不知道选哪个就保持默认。只有服务商文档明确要求其他协议，或调用报“格式不对”时才需要更换。',
}

const en: PlainText = {
  guideButton: 'Quick start',
  guideTitle: 'Quick start',
  guideIntro: 'Thirty seconds and three steps — that is all you need to get going.',
  guideSteps: [
    {
      title: 'What it does for you',
      lines: [
        'Every AI model has its own habits when asked to pick numbers off the top of its head — a bit like handwriting. Ask it to list about 300 numbers, compare them with the {count} models built into the app, and you will see which one it resembles most.',
        'Typical use: checking whether an API or reseller is really serving the model it claims.',
      ],
    },
    {
      title: 'Two ways to use it',
      lines: [
        'Manual: click Copy, send the prompt to any chat model, wait for the full reply, paste it back into the box, then click Verify. No setup needed — good for an occasional check.',
        'API: switch to the API tab, enter the API address, API key and model, then click Start sampling. The app asks three questions and scores the replies for you.',
      ],
    },
    {
      title: 'Reading the result',
      lines: [
        'You get the closest model and a confidence score — higher means more certain.',
        'It only compares against the {count} models in the reference library, and a model that is not listed will never show up. Do not treat a single run as final proof; retest with fresh prompts for more reliability.',
      ],
    },
  ],
  guideFootnote: 'Lost track? Click Quick start at the top right to reopen this guide anytime.',
  guideStart: 'Get started',
  howToManual: 'How: ① click Copy on a card and send the prompt to any chat model ② paste the full reply below ③ fill at least 1 reply (3 is best), then click Verify',
  howToApi: 'How: fill in the API address, API key and model, then click Start sampling — the app asks three questions and scores them for you',
  resultReading: 'In plain words: these replies look most like “{name}”. Confidence shows how sure the match is — higher means more certain. Treat it as a hint, and retest with fresh prompts to confirm.',
  protocolHint: 'Not sure which to pick? Keep the default. Change it only when your provider’s docs require another protocol or calls fail with a format error.',
}

const zhHant: PlainText = {
  guideButton: '新手指引',
  guideTitle: '新手指引',
  guideIntro: '花 30 秒看完下面三步，就知道怎麼用了。',
  guideSteps: [
    {
      title: '它能幫你做什麼',
      lines: [
        '每個 AI 模型「隨手」寫數字都有自己的習慣，就像筆跡一樣。讓它憑第一反應列出約 300 個數字，再和內建的 {count} 個型號逐一比對，就能看出它最像誰。',
        '最常見的用途：核對某個 API 或中轉站給你的，是不是它宣稱的那個模型。',
      ],
    },
    {
      title: '兩種用法，選一種就行',
      lines: [
        '手動：點「複製」把題目發給任意聊天模型，等它答完，把整段回答貼回框裡，再點「驗證」。不用填任何配置，適合偶爾測一次。',
        'API：切到「API」，填好介面網址、API Key 和模型，點「開始取樣」。應用程式會自動問完三道題並給出結果。',
      ],
    },
    {
      title: '怎麼看結果',
      lines: [
        '結果會給出最接近的型號和「置信度」——數字越大，越有把握。',
        '它只在參考庫的 {count} 個型號裡比較，沒收錄的模型不會出現在結果裡，所以別把一次結果當成唯一證據；換一組題多測幾次會更可靠。',
      ],
    },
  ],
  guideFootnote: '忘了也沒關係：隨時點右上角的「新手指引」就能再看。',
  guideStart: '開始使用',
  howToManual: '怎麼用：① 點卡片上的「複製」，把題目發給任意聊天模型 ② 等它答完，把整段回答貼到下方 ③ 至少填 1 條（建議 3 條）後點「驗證」',
  howToApi: '怎麼用：填好介面網址、API Key 和模型，點「開始取樣」——應用程式會自動問完 3 道題並把結果算好',
  resultReading: '大白話：這批回答最像「{name}」寫的。置信度表示它有多大把握——數值越高越確定；結論僅供參考，建議換一組題再測一次確認。',
  protocolHint: '不知道選哪個就保持預設。只有服務商文件明確要求其他協定，或呼叫報「格式不對」時才需要更換。',
}

function withModelCount(text: PlainText, modelCount: number): PlainText {
  const count = String(modelCount)
  return {
    ...text,
    guideSteps: text.guideSteps.map(step => ({
      title: step.title,
      lines: step.lines.map(line => line.replaceAll('{count}', count)),
    })),
  }
}

export function plainText(locale: Locale, modelCount = 90): PlainText {
  if (locale === 'zh-Hant') return withModelCount(zhHant, modelCount)
  if (locale === 'zh') return withModelCount(zh, modelCount)
  return withModelCount(en, modelCount)
}
