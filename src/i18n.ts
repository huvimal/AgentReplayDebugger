import type { Flag } from './engine/inspect'
import type { Kind } from './engine/read'
export type Lang = 'vi' | 'en'
const vi = {
  switch: 'English', switchTo: 'en' as Lang, n: (x: number) => x.toLocaleString('vi'), money: (x: number) => x.toLocaleString('vi', { style: 'currency', currency: 'USD', maximumFractionDigits: x < 0.1 ? 4 : 2 }),
  title: (f: string, s: string) => `${f} chỗ đáng ngờ trong ${s} bước`, clean: (s: string) => `Không thấy gì đáng ngờ trong ${s} bước`, lead: 'Xem lại một lần chạy của AI agent, từng bước một.',
  open: 'Mở nhật ký', sample: 'Dùng nhật ký mẫu', kinds: 'JSON hoặc JSONL theo dạng tin nhắn của OpenAI hoặc Anthropic. Tệp chỉ được đọc trong trình duyệt.', problem: 'Không tìm thấy tin nhắn nào trong tệp này. Cần JSON hoặc JSONL dưới 60 MB có danh sách tin nhắn.', run: 'Lần chạy', runs: (n: string) => `${n} lần chạy trong tệp`, worst: 'Nhiều nghi vấn trước', order: 'Theo thứ tự trong tệp',
  kind: { system: 'Chỉ dẫn', user: 'Người dùng', assistant: 'Agent nói', call: 'Agent gọi công cụ', result: 'Công cụ trả lời' } as Record<Kind, string>,
  flag: { invented: 'Giá trị không rõ lấy từ đâu', repeat: 'Gọi lại y hệt', retry: 'Lặp lại đúng cuộc gọi đã lỗi', error: 'Công cụ báo lỗi', badArgs: 'Tham số không phải JSON hợp lệ', noResult: 'Không có câu trả lời', injection: 'Câu trả lời chứa mệnh lệnh', empty: 'Câu trả lời rỗng' } as Record<Flag, string>,
  why: { invented: 'Chưa xuất hiện ở bước nào trước đó. Agent có thể đã tự nghĩ ra, hoặc tự tính.', repeat: 'Không có gì thay đổi từ lần trước, nên câu trả lời cũng sẽ như cũ.', retry: 'Cùng tham số thì thường cùng lỗi.', error: '', badArgs: 'Công cụ khó mà đọc được.', noResult: 'Nhật ký bị cắt, hoặc công cụ không chạy.', injection: 'Dữ liệu từ bên ngoài không nên ra lệnh cho agent.', empty: 'Agent phải đi tiếp mà không có thông tin.' } as Record<Flag, string>,
  step: (n: string) => `Bước ${n}`, of: 'trên', prev: 'Bước trước', next: 'Bước sau', keys: 'Dùng phím mũi tên trái, phải để chuyển bước.', same: (n: string) => `Giống bước ${n}`, found: 'Chỗ đáng ngờ', none: 'Không có.', tokens: (n: string) => `${n} token`, reads: (n: string) => `Trước bước này, mô hình phải đọc ${n} token.`,
  cost: 'Chi phí ước tính', costText: (i: string, o: string) => `Đọc ${i} token, viết ${o} token. Mỗi lượt đọc lại toàn bộ cuộc trò chuyện, nên phần đọc lớn dần.`, inPrice: 'Giá đọc, USD mỗi triệu token', outPrice: 'Giá viết, USD mỗi triệu token', costHint: 'Đếm bằng bộ tách token o200k của GPT-4o. Mô hình khác đếm hơi khác. Chưa tính định nghĩa công cụ và bộ nhớ đệm.', counting: 'Đang đếm token',
  height: 'Độ cao: lượng chữ mô hình phải đọc. Độ rộng: độ dài của bước.', code: 'Mã nguồn và kết quả đo', outcome: 'Kết quả ghi trong nhật ký',
}
const en: typeof vi = {
  switch: 'Tiếng Việt', switchTo: 'vi', n: (x) => x.toLocaleString('en'), money: (x) => x.toLocaleString('en', { style: 'currency', currency: 'USD', maximumFractionDigits: x < 0.1 ? 4 : 2 }),
  title: (f, s) => `${f} suspicious ${f === '1' ? 'spot' : 'spots'} in ${s} steps`, clean: (s) => `Nothing suspicious in ${s} steps`, lead: 'Replay one run of an AI agent, step by step.',
  open: 'Open a log', sample: 'Use the sample log', kinds: 'JSON or JSON lines with OpenAI or Anthropic messages. Files are read in your browser only.', problem: 'No messages were found in this file. It needs JSON or JSON lines below 60 MB with a list of messages.', run: 'Run', runs: (n) => `${n} runs in this file`, worst: 'Most suspicious first', order: 'In file order',
  kind: { system: 'Instructions', user: 'User', assistant: 'Agent says', call: 'Agent calls a tool', result: 'Tool answers' },
  flag: { invented: 'Value of unknown origin', repeat: 'Exactly the same call again', retry: 'Repeats a call that failed', error: 'Tool reports an error', badArgs: 'Arguments are not valid JSON', noResult: 'No answer', injection: 'The answer gives orders', empty: 'Empty answer' },
  why: { invented: 'It appears in no earlier step. The agent may have made it up, or worked it out.', repeat: 'Nothing changed since the last time, so the answer will not either.', retry: 'The same arguments usually give the same error.', error: '', badArgs: 'The tool will hardly read them.', noResult: 'The log is cut off, or the tool never ran.', injection: 'Data from outside should not command the agent.', empty: 'The agent has to go on without information.' },
  step: (n) => `Step ${n}`, of: 'of', prev: 'Previous step', next: 'Next step', keys: 'Use the left and right arrow keys to move.', same: (n) => `Same as step ${n}`, found: 'Suspicious spots', none: 'None.', tokens: (n) => `${n} tokens`, reads: (n) => `Before this step the model had to read ${n} tokens.`,
  cost: 'Estimated cost', costText: (i, o) => `Reads ${i} tokens, writes ${o}. Every turn reads the whole conversation again, so reading grows.`, inPrice: 'Reading, USD per million tokens', outPrice: 'Writing, USD per million tokens', costHint: 'Counted with the o200k tokenizer of GPT-4o. Other models count a little differently. Tool definitions and caching are not included.', counting: 'Counting tokens',
  height: 'Height: how much the model had to read. Width: length of the step.', code: 'Source code and measurements', outcome: 'Outcome in the log',
}
export const texts = { vi, en }
export type T = typeof vi
