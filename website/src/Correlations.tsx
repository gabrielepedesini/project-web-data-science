import {useMemo} from 'react'
import type {Detail, Observation} from './data'

const indicators = [
  {index: 3, label: 'Flyer products'},
  {index: 4, label: 'Products on display'},
  {index: 5, label: 'Temporary price reduction only'},
  {index: 7, label: 'Share below base price'},
  {index: 6, label: 'Average discount'},
]
const names = ['Bag Snacks', 'Cold Cereal', 'Frozen Pizza', 'Oral Hygiene Products']

function withinStore(history: Record<string, Observation[]>, index: number) {
  let cross = 0, salesSquares = 0, indicatorSquares = 0, count = 0, stores = 0
  for (const rows of Object.values(history)) {
    const pairs = rows.flatMap(row => {
      const sales = row[0], indicator = row[index]
      return row[9] === true && typeof sales === 'number' && typeof indicator === 'number' ? [[sales, indicator]] : []
    })
    if (!pairs.length) continue
    stores++
    count += pairs.length
    const meanSales = pairs.reduce((sum, pair) => sum + pair[0], 0) / pairs.length
    const meanIndicator = pairs.reduce((sum, pair) => sum + pair[1], 0) / pairs.length
    for (const [sales, indicator] of pairs) {
      const x = sales - meanSales, y = indicator - meanIndicator
      cross += x * y
      salesSquares += x * x
      indicatorSquares += y * y
    }
  }
  const denominator = Math.sqrt(salesSquares * indicatorSquares)
  return {value: denominator ? cross / denominator : null, count, stores}
}

function cellColor(value: number | null) {
  if (value === null) return '#f2f4f6'
  const strength = Math.min(1, Math.abs(value))
  const base = [248, 249, 250], target = value >= 0 ? [179, 38, 30] : [0, 87, 184]
  return `rgb(${base.map((channel, i) => Math.round(channel + (target[i] - channel) * strength)).join(',')})`
}

export default function Correlations({series}: {series: Detail[]}) {
  const rows = useMemo(() => series.map(category => indicators.map(indicator => withinStore(category.history, indicator.index))), [series])
  return <section className="correlations" aria-labelledby="correlations-heading">
    <h4 id="correlations-heading">Sales, prices and promotions</h4>
    <p>How do weekly sales move with prices and promotions within each store? The table shows Pearson correlations across the full dataset.</p>
    <div className="correlation-table-wrap"><table className="correlation-table">
      <caption className="visually-hidden">Within-store Pearson correlation with weekly sales</caption>
      <thead><tr><th scope="col">Category</th>{indicators.map(indicator => <th key={indicator.index} scope="col">{indicator.label}</th>)}</tr></thead>
      <tbody>{rows.map((values, i) => <tr key={names[i]}><th scope="row">{names[i]}</th>{values.map((entry, j) =>
        <td key={indicators[j].index} style={{backgroundColor:cellColor(entry.value)}} title={`${entry.count.toLocaleString()} store-weeks across ${entry.stores} stores`}>
          {entry.value === null ? 'Not available' : Math.abs(entry.value) < .005 ? '0.00' : entry.value.toFixed(2)}
        </td>)}</tr>)}</tbody>
    </table></div>
    <div className="correlation-legend" aria-label="Color scale: negative correlations are blue, zero is white, positive correlations are red"><span>-1</span><span className="correlation-gradient"/><span>+1</span><span>Pearson correlation</span></div>
    <p className="chart-note">Positive values indicate that sales and the indicator tend to rise together within stores. The correlations are descriptive and do not show cause and effect.</p>
  </section>
}
