import React, { useState, useEffect } from 'react';
import { Play, Plus, Trash2, RotateCcw } from 'lucide-react';

const CPUScheduler = () => {
  const [processes, setProcesses] = useState([
    { id: 1, arrival: 0, burst: 5, priority: 2 },
    { id: 2, arrival: 1, burst: 3, priority: 1 },
    { id: 3, arrival: 2, burst: 8, priority: 3 },
    { id: 4, arrival: 3, burst: 6, priority: 2 }
  ]);
  const [algorithm, setAlgorithm] = useState('FCFS');
  const [quantum, setQuantum] = useState(2);
  const [results, setResults] = useState(null);
  const [ganttChart, setGanttChart] = useState([]);

  const algorithms = ['FCFS', 'SJF', 'SRTF', 'Priority', 'Round Robin'];

  const addProcess = () => {
    const newId = processes.length > 0 ? Math.max(...processes.map(p => p.id)) + 1 : 1;
    setProcesses([...processes, { id: newId, arrival: 0, burst: 5, priority: 1 }]);
  };

  const removeProcess = (id) => {
    setProcesses(processes.filter(p => p.id !== id));
  };

  const updateProcess = (id, field, value) => {
    setProcesses(processes.map(p => 
      p.id === id ? { ...p, [field]: parseInt(value) || 0 } : p
    ));
  };

  const reset = () => {
    setProcesses([
      { id: 1, arrival: 0, burst: 5, priority: 2 },
      { id: 2, arrival: 1, burst: 3, priority: 1 },
      { id: 3, arrival: 2, burst: 8, priority: 3 },
      { id: 4, arrival: 3, burst: 6, priority: 2 }
    ]);
    setResults(null);
    setGanttChart([]);
  };

  const fcfs = (procs) => {
    const sorted = [...procs].sort((a, b) => a.arrival - b.arrival);
    let time = 0;
    const chart = [];
    const results = [];

    sorted.forEach(p => {
      if (time < p.arrival) time = p.arrival;
      const start = time;
      const finish = time + p.burst;
      
      chart.push({ id: p.id, start, end: finish });
      results.push({
        id: p.id,
        arrival: p.arrival,
        burst: p.burst,
        completion: finish,
        turnaround: finish - p.arrival,
        waiting: start - p.arrival
      });
      
      time = finish;
    });

    return { results, chart };
  };

  const sjf = (procs) => {
    const remaining = procs.map(p => ({ ...p, remaining: p.burst }));
    let time = 0;
    const chart = [];
    const results = [];
    const completed = [];

    while (completed.length < procs.length) {
      const available = remaining.filter(p => 
        p.arrival <= time && !completed.includes(p.id)
      );

      if (available.length === 0) {
        time++;
        continue;
      }

      const shortest = available.reduce((min, p) => 
        p.burst < min.burst ? p : min
      );

      const start = time;
      const finish = time + shortest.burst;
      
      chart.push({ id: shortest.id, start, end: finish });
      results.push({
        id: shortest.id,
        arrival: shortest.arrival,
        burst: shortest.burst,
        completion: finish,
        turnaround: finish - shortest.arrival,
        waiting: start - shortest.arrival
      });
      
      completed.push(shortest.id);
      time = finish;
    }

    return { results, chart };
  };

  const srtf = (procs) => {
    const remaining = procs.map(p => ({ ...p, remaining: p.burst }));
    let time = 0;
    const chart = [];
    const results = [];
    const maxTime = Math.max(...procs.map(p => p.arrival + p.burst)) * 2;

    while (remaining.some(p => p.remaining > 0) && time < maxTime) {
      const available = remaining.filter(p => 
        p.arrival <= time && p.remaining > 0
      );

      if (available.length === 0) {
        time++;
        continue;
      }

      const shortest = available.reduce((min, p) => 
        p.remaining < min.remaining ? p : min
      );

      const lastEntry = chart[chart.length - 1];
      if (lastEntry && lastEntry.id === shortest.id) {
        lastEntry.end = time + 1;
      } else {
        chart.push({ id: shortest.id, start: time, end: time + 1 });
      }

      shortest.remaining--;
      time++;

      if (shortest.remaining === 0) {
        results.push({
          id: shortest.id,
          arrival: shortest.arrival,
          burst: shortest.burst,
          completion: time,
          turnaround: time - shortest.arrival,
          waiting: time - shortest.arrival - shortest.burst
        });
      }
    }

    return { results, chart };
  };

  const priority = (procs) => {
    const sorted = [...procs].sort((a, b) => {
      if (a.arrival === b.arrival) return a.priority - b.priority;
      return a.arrival - b.arrival;
    });
    
    let time = 0;
    const chart = [];
    const results = [];
    const completed = [];

    while (completed.length < procs.length) {
      const available = sorted.filter(p => 
        p.arrival <= time && !completed.includes(p.id)
      );

      if (available.length === 0) {
        time++;
        continue;
      }

      const highest = available.reduce((min, p) => 
        p.priority < min.priority ? p : min
      );

      const start = time;
      const finish = time + highest.burst;
      
      chart.push({ id: highest.id, start, end: finish });
      results.push({
        id: highest.id,
        arrival: highest.arrival,
        burst: highest.burst,
        completion: finish,
        turnaround: finish - highest.arrival,
        waiting: start - highest.arrival
      });
      
      completed.push(highest.id);
      time = finish;
    }

    return { results, chart };
  };

  const roundRobin = (procs, q) => {
    const queue = [];
    const remaining = procs.map(p => ({ ...p, remaining: p.burst }));
    let time = 0;
    const chart = [];
    const results = [];
    const maxTime = Math.max(...procs.map(p => p.arrival + p.burst)) * 3;

    remaining.sort((a, b) => a.arrival - b.arrival);
    let idx = 0;

    while (remaining.some(p => p.remaining > 0) && time < maxTime) {
      while (idx < remaining.length && remaining[idx].arrival <= time) {
        if (remaining[idx].remaining > 0 && !queue.find(p => p.id === remaining[idx].id)) {
          queue.push(remaining[idx]);
        }
        idx++;
      }

      if (queue.length === 0) {
        time++;
        continue;
      }

      const current = queue.shift();
      const execTime = Math.min(q, current.remaining);
      
      chart.push({ id: current.id, start: time, end: time + execTime });
      current.remaining -= execTime;
      time += execTime;

      while (idx < remaining.length && remaining[idx].arrival <= time) {
        if (remaining[idx].remaining > 0 && !queue.find(p => p.id === remaining[idx].id)) {
          queue.push(remaining[idx]);
        }
        idx++;
      }

      if (current.remaining > 0) {
        queue.push(current);
      } else {
        results.push({
          id: current.id,
          arrival: current.arrival,
          burst: current.burst,
          completion: time,
          turnaround: time - current.arrival,
          waiting: time - current.arrival - current.burst
        });
      }
    }

    return { results, chart };
  };

  const simulate = () => {
    if (processes.length === 0) return;

    let result;
    switch (algorithm) {
      case 'FCFS':
        result = fcfs(processes);
        break;
      case 'SJF':
        result = sjf(processes);
        break;
      case 'SRTF':
        result = srtf(processes);
        break;
      case 'Priority':
        result = priority(processes);
        break;
      case 'Round Robin':
        result = roundRobin(processes, quantum);
        break;
      default:
        result = fcfs(processes);
    }

    setResults(result.results);
    setGanttChart(result.chart);
  };

  const calculateAverages = () => {
    if (!results) return null;
    
    const avgTurnaround = results.reduce((sum, p) => sum + p.turnaround, 0) / results.length;
    const avgWaiting = results.reduce((sum, p) => sum + p.waiting, 0) / results.length;
    
    return { avgTurnaround: avgTurnaround.toFixed(2), avgWaiting: avgWaiting.toFixed(2) };
  };

  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">CPU Scheduling Simulator</h1>
          <p className="text-gray-600">Operating System Lab - Compare different scheduling algorithms</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Algorithm Selection</h2>
            <select
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded mb-4"
            >
              {algorithms.map(alg => (
                <option key={alg} value={alg}>{alg}</option>
              ))}
            </select>
            
            {algorithm === 'Round Robin' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Time Quantum: {quantum}
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={quantum}
                  onChange={(e) => setQuantum(parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
            )}

            <div className="flex gap-2 mt-4">
              <button
                onClick={simulate}
                className="flex-1 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 flex items-center justify-center gap-2"
              >
                <Play size={18} /> Simulate
              </button>
              <button
                onClick={reset}
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
              >
                <RotateCcw size={18} />
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-800">Process Table</h2>
              <button
                onClick={addProcess}
                className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600 flex items-center gap-2"
              >
                <Plus size={18} /> Add Process
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-2 text-left">Process</th>
                    <th className="p-2 text-left">Arrival Time</th>
                    <th className="p-2 text-left">Burst Time</th>
                    {(algorithm === 'Priority') && (
                      <th className="p-2 text-left">Priority</th>
                    )}
                    <th className="p-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {processes.map(p => (
                    <tr key={p.id} className="border-b">
                      <td className="p-2 font-semibold">P{p.id}</td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={p.arrival}
                          onChange={(e) => updateProcess(p.id, 'arrival', e.target.value)}
                          className="w-20 p-1 border border-gray-300 rounded"
                          min="0"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={p.burst}
                          onChange={(e) => updateProcess(p.id, 'burst', e.target.value)}
                          className="w-20 p-1 border border-gray-300 rounded"
                          min="1"
                        />
                      </td>
                      {(algorithm === 'Priority') && (
                        <td className="p-2">
                          <input
                            type="number"
                            value={p.priority}
                            onChange={(e) => updateProcess(p.id, 'priority', e.target.value)}
                            className="w-20 p-1 border border-gray-300 rounded"
                            min="1"
                          />
                        </td>
                      )}
                      <td className="p-2">
                        <button
                          onClick={() => removeProcess(p.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {ganttChart.length > 0 && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Gantt Chart</h2>
            <div className="overflow-x-auto">
              <div className="flex items-center min-w-max">
                {ganttChart.map((item, idx) => (
                  <div key={idx} className="flex flex-col items-center">
                    <div
                      className="h-16 flex items-center justify-center text-white font-semibold"
                      style={{
                        width: `${(item.end - item.start) * 40}px`,
                        backgroundColor: colors[(item.id - 1) % colors.length],
                        borderRight: '1px solid white'
                      }}
                    >
                      P{item.id}
                    </div>
                    <div className="flex">
                      <span className="text-xs">{item.start}</span>
                      {idx === ganttChart.length - 1 && (
                        <span className="text-xs ml-auto" style={{ marginLeft: `${(item.end - item.start) * 40 - 20}px` }}>
                          {item.end}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {results && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Results</h2>
            <div className="overflow-x-auto mb-6">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-3 text-left">Process</th>
                    <th className="p-3 text-left">Arrival</th>
                    <th className="p-3 text-left">Burst</th>
                    <th className="p-3 text-left">Completion</th>
                    <th className="p-3 text-left">Turnaround</th>
                    <th className="p-3 text-left">Waiting</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map(r => (
                    <tr key={r.id} className="border-b">
                      <td className="p-3 font-semibold">P{r.id}</td>
                      <td className="p-3">{r.arrival}</td>
                      <td className="p-3">{r.burst}</td>
                      <td className="p-3">{r.completion}</td>
                      <td className="p-3">{r.turnaround}</td>
                      <td className="p-3">{r.waiting}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {calculateAverages() && (
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Average Turnaround Time</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {calculateAverages().avgTurnaround}
                  </p>
                </div>
                <div className="bg-green-50 p-4 rounded">
                  <p className="text-sm text-gray-600">Average Waiting Time</p>
                  <p className="text-2xl font-bold text-green-600">
                    {calculateAverages().avgWaiting}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CPUScheduler;