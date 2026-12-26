/** リズムギターの基本パターン。1 マス = 1/grid 拍 */
export type Stroke = 'D' | 'U' | 'B' | 'x' | '.' // ダウン / アップ / 低音だけ / ミュート / 休み
export interface StrumStyle {
  id: string
  label: string
  beats: number
  grid: number
  swing?: boolean
  pattern: Stroke[]
  short?: boolean // 音を短く切る
  tempo: number
  tip: string
}
const s = (p: string) => p.replace(/[ |]/g, '').split('') as Stroke[]

export const STRUMS: StrumStyle[] = [
  { id: 'quarter', label: '4分刻み', beats: 4, grid: 1, pattern: s('D D D D'), tempo: 80, tip: '4拍とも同じ音量・同じ長さで。まずはここが安定してから先へ。' },
  { id: 'bass', label: '低音 + コード', beats: 4, grid: 1, pattern: s('B D B D'), tempo: 84, tip: '1・3拍は低音弦だけ、2・4拍は残りの弦。右手の狙いを分けます。' },
  { id: 'waltz', label: 'ワルツ', beats: 3, grid: 1, pattern: s('B D D'), tempo: 100, tip: '1拍目の低音を長めに、2・3拍は軽く短く。' },
  { id: 'swing', label: 'スウィング 4つ切り', beats: 4, grid: 1, pattern: s('D D D D'), short: true, tempo: 120, tip: '左手の力を抜いて音を切ります。2・4拍をわずかに強く。' },
  { id: 'eighth', label: '8ビート', beats: 4, grid: 2, pattern: s('D. DU .U DU'), tempo: 88, tip: '右手は8分で振り続け、鳴らさない所は空振りします。' },
  { id: 'charleston', label: 'チャールストン型シンコペーション', beats: 4, grid: 2, swing: true, pattern: s('D. .U .. ..'), short: true, tempo: 112, tip: '2拍目の裏に置く音を急がないこと。足で4分を踏み続けます。' },
  { id: 'beguine', label: 'ビギン系ラテン', beats: 4, grid: 2, pattern: s('B. DU D. DU'), tempo: 104, tip: '1拍目は低音で支え、裏拍のアップを軽く入れます。' },
  { id: 'bossa', label: 'ボサノヴァ系', beats: 8, grid: 2, pattern: s('D. .D .. D. | .. D. .D ..'), short: true, tempo: 120, tip: '2小節で1組。シンコペーションの位置を口で歌えるようにしてから弾きます。' },
  { id: 'sixteenth', label: '16ビート', beats: 4, grid: 4, pattern: s('D..x x.DU .UDU x.DU'), tempo: 76, tip: '16分で手首を振り続け、ミュート(×)で隙間を埋めます。' },
]
