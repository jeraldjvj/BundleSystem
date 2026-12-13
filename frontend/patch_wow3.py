import io

path = 'src/components/CapaReport.jsx'
content = io.open(path, encoding='utf-8').read()

# Filas WoW al final de la tabla de cada ciudad
old = """                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        ))}
        </>"""
new = """                      </td>
                    </tr>
                  ))}
                  {wowCities[city] && (() => {
                    const isShare = modeOf(city) === 'share';
                    const prevWeekNum = weekInfo.week - 1 >= 1 ? weekInfo.week - 1 : 53;
                    const agg = (list) => {
                      const sums = {};
                      let grand = 0;
                      list.forEach(r => {
                        Object.entries(r.brands || {}).forEach(([b, qty]) => {
                          const key = b.toLowerCase();
                          sums[key] = (sums[key] || 0) + qty;
                          grand += qty;
                        });
                      });
                      return { sums, grand };
                    };
                    const curCity = agg(stores);
                    const prevCityRows = (prevRows || []).filter(r => r.city === city);
                    const prevCity = agg(prevCityRows);
                    const dataRow = (label, data, isPrev) => (
                      <tr key={label}>
                        <td style={{ padding: '0.55rem 1rem', borderTop: '1px solid #e8ecf5' }}>
                          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isPrev ? '#666' : '#1a2340' }}>{label}</div>
                        </td>
                        {columns.map(key => {
                          const qty = data.sums[key] || 0;
                          const pctShare = data.grand > 0 ? (qty / data.grand) * 100 : 0;
                          const hasValue = isShare ? pctShare > 0 : qty > 0;
                          return (
                            <td key={key} style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontSize: '0.82rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', color: hasValue ? (isPrev ? '#666' : '#1a2340') : '#ccc', fontWeight: hasValue ? 600 : 400, minWidth: '52px' }}>
                              {hasValue ? (isShare ? pctShare.toFixed(1) + '%' : qty) : '—'}
                            </td>
                          );
                        })}
                        <td style={{ padding: '0.55rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5' }}>
                          {isShare ? (
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: data.grand > 0 ? '#1a2340' : '#bbb' }}>
                              {data.grand > 0 ? '100%' : '—'}
                            </span>
                          ) : (
                            <span style={{
                              display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                              backgroundColor: data.grand > 0 ? (isPrev ? '#8a93ad' : '#2d3f6e') : '#e9e9e9', color: data.grand > 0 ? 'white' : '#999',
                              fontSize: '0.82rem', fontWeight: 700
                            }}>
                              {data.grand}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                    return (
                      <>
                        {dataRow(`Semana W${weekInfo.week}`, curCity, false)}
                        {dataRow(`Semana W${prevWeekNum}`, prevCity, true)}
                        <tr style={{ backgroundColor: '#f4f6fb' }}>
                          <td style={{ padding: '0.55rem 1rem', borderTop: '1px solid #e8ecf5' }}>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1a2340' }}>WoW</div>
                          </td>
                          {columns.map(key => {
                            const cur = curCity.sums[key] || 0;
                            const prev = prevCity.sums[key] || 0;
                            const curPct = curCity.grand > 0 ? (cur / curCity.grand) * 100 : 0;
                            const prevPct = prevCity.grand > 0 ? (prev / prevCity.grand) * 100 : 0;
                            const diff = isShare ? curPct - prevPct : cur - prev;
                            if (diff === 0) {
                              return (
                                <td key={key} style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontSize: '0.8rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', color: '#bbb', minWidth: '52px' }}>
                                  —
                                </td>
                              );
                            }
                            const positive = diff > 0;
                            return (
                              <td key={key} style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontSize: '0.8rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', fontWeight: 700, color: positive ? '#16a34a' : '#dc3545', minWidth: '52px' }}>
                                {positive ? '+ ' : '- '}{isShare ? Math.abs(diff).toFixed(1) + '%' : Math.abs(diff)}
                              </td>
                            );
                          })}
                          <td style={{ padding: '0.55rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5' }}>
                            {(() => {
                              if (isShare) {
                                return <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#bbb' }}>—</span>;
                              }
                              const diff = curCity.grand - prevCity.grand;
                              if (diff === 0) {
                                return <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#bbb' }}>—</span>;
                              }
                              const positive = diff > 0;
                              return (
                                <span style={{
                                  display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                                  backgroundColor: positive ? '#16a34a' : '#dc3545', color: 'white', fontSize: '0.8rem', fontWeight: 700
                                }}>
                                  {positive ? '+' : ''}{diff}
                                </span>
                              );
                            })()}
                          </td>
                        </tr>
                      </>
                    );
                  })()}
                </tbody>
              </table>
            </div>

          </div>
        ))}
        </>"""
assert old in content, 'city tbody anchor'
content = content.replace(old, new, 1)

io.open(path, 'w', encoding='utf-8', newline='\n').write(content)
print('ok')
