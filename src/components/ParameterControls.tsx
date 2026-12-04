import { useState } from 'react';
import { Flame, Wind, Gauge, Beaker, Snowflake, Zap, RotateCcw } from 'lucide-react';
import {
  temperatureUnits,
  pressureUnits,
  volumeUnits,
  TemperatureUnit,
  PressureUnit,
  VolumeUnit,
} from '../lib/unitConversions';

interface ParameterControlsProps {
  temperature: number;
  pressure: number;
  volume: number;
  atmosphere: string;
  onTemperatureChange: (temp: number) => void;
  onPressureChange: (pressure: number) => void;
  onVolumeChange: (volume: number) => void;
  onAtmosphereChange: (atmosphere: string) => void;
}

const ATMOSPHERE_META: Record<string, { label: string; badge: string; detail: string }> = {
  air: { label: 'Air (78% N₂ / 21% O₂)', badge: 'Oxidizing', detail: 'Supports combustion & oxidation' },
  oxygen: { label: 'Pure Oxygen (O₂)', badge: 'High O₂', detail: 'Accelerates vigorous combustion' },
  nitrogen: { label: 'Nitrogen (N₂)', badge: 'Inert', detail: 'Prevents unwanted oxidation' },
  argon: { label: 'Argon (Ar)', badge: 'Noble', detail: 'Ultra-inert glovebox atmosphere' },
  vacuum: { label: 'Vacuum (0 atm gas)', badge: 'Evacuated', detail: 'Zero ambient gas collisions' },
  CO2: { label: 'Carbon Dioxide (CO₂)', badge: 'Quenching', detail: 'Suppresses flame; carbonate-forming' },
};

const PRESETS = [
  { id: 'stp', label: 'STP', icon: Beaker, temp: 298.15, pressure: 1.0, volume: 1.0, atmosphere: 'air' },
  { id: 'cryo', label: 'Cryo', icon: Snowflake, temp: 77.35, pressure: 1.0, volume: 1.0, atmosphere: 'nitrogen' },
  { id: 'boil', label: 'Reflux', icon: Flame, temp: 373.15, pressure: 1.0, volume: 1.0, atmosphere: 'air' },
  { id: 'furnace', label: 'Furnace', icon: Zap, temp: 1200, pressure: 1.0, volume: 1.0, atmosphere: 'oxygen' },
  { id: 'autoclave', label: 'High-P', icon: Gauge, temp: 650, pressure: 50.0, volume: 0.5, atmosphere: 'nitrogen' },
];

export function ParameterControls({
  temperature,
  pressure,
  volume,
  atmosphere,
  onTemperatureChange,
  onPressureChange,
  onVolumeChange,
  onAtmosphereChange,
}: ParameterControlsProps) {
  const [tempUnit, setTempUnit] = useState<TemperatureUnit>('K');
  const [pressureUnit, setPressureUnit] = useState<PressureUnit>('atm');
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>('L');

  const atmosphereOptions = ['air', 'oxygen', 'nitrogen', 'argon', 'vacuum', 'CO2'];

  const displayTemp = temperatureUnits[tempUnit].fromKelvin(temperature);
  const displayPressure = pressureUnits[pressureUnit].fromAtm(pressure);
  const displayVolume = volumeUnits[volumeUnit].fromL(volume);

  const handleTempChange = (raw: string) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;
    const kelvin = Math.max(1, Math.min(5000, temperatureUnits[tempUnit].toKelvin(parsed)));
    onTemperatureChange(kelvin);
  };

  const handlePressureChange = (raw: string) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;
    const atm = Math.max(0.001, Math.min(100, pressureUnits[pressureUnit].toAtm(parsed)));
    onPressureChange(atm);
  };

  const handleVolumeChange = (raw: string) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;
    const liters = Math.max(0.05, Math.min(100, volumeUnits[volumeUnit].toL(parsed)));
    onVolumeChange(liters);
  };

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    onTemperatureChange(preset.temp);
    onPressureChange(preset.pressure);
    onVolumeChange(preset.volume);
    onAtmosphereChange(preset.atmosphere);
  };

  const atmInfo = ATMOSPHERE_META[atmosphere] ?? ATMOSPHERE_META.air;
  const tempCelsius = temperature - 273.15;

  return (
    <div className="lab-card p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-white tracking-tight">Environmental Controls</h3>
          <p className="text-xs text-slate-400">Thermodynamic &amp; vessel boundary state</p>
        </div>
        <button
          type="button"
          onClick={() => applyPreset(PRESETS[0])}
          title="Reset to STP (298.15 K, 1 atm)"
          className="text-xs text-slate-400 hover:text-cyan-300 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800/80 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          STP
        </button>
      </div>

      {/* Quick Presets */}
      <div className="grid grid-cols-5 gap-1.5">
        {PRESETS.map((preset) => {
          const Icon = preset.icon;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="flex flex-col items-center gap-1 py-1.5 px-1 rounded-lg bg-slate-950/70 hover:bg-slate-800/90 border border-slate-800 hover:border-cyan-500/40 text-slate-300 hover:text-white transition-all text-[11px] font-medium"
            >
              <Icon className="w-3.5 h-3.5 text-cyan-400" />
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {/* Temperature */}
        <div className="lab-card-inner p-3.5">
          <div className="flex items-center justify-between mb-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Flame className="w-4 h-4 text-orange-400" />
              Temperature
            </label>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-mono font-bold text-orange-300 tabular-nums-mono">
                {displayTemp.toFixed(1)}
              </span>
              <select
                aria-label="Temperature unit"
                value={tempUnit}
                onChange={(e) => setTempUnit(e.target.value as TemperatureUnit)}
                className="bg-slate-900 border border-slate-700 rounded-md px-1.5 py-0.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
              >
                {Object.keys(temperatureUnits).map((key) => (
                  <option key={key} value={key}>
                    °{key === 'K' ? 'K' : key}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2 mb-2">
            <input
              type="number"
              step="1"
              value={Number(displayTemp.toFixed(2))}
              onChange={(e) => handleTempChange(e.target.value)}
              className="w-28 lab-input py-1 px-2.5 text-xs font-mono"
            />
            <span className="text-[11px] text-slate-400 font-mono">
              {temperature.toFixed(1)} K / {tempCelsius.toFixed(1)} °C
            </span>
          </div>
          <input
            type="range"
            min={temperatureUnits[tempUnit].fromKelvin(1)}
            max={temperatureUnits[tempUnit].fromKelvin(3000)}
            step="1"
            value={Math.min(
              temperatureUnits[tempUnit].fromKelvin(3000),
              Math.max(temperatureUnits[tempUnit].fromKelvin(1), displayTemp)
            )}
            onChange={(e) => handleTempChange(e.target.value)}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
          />
          <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
            <span>{temperatureUnits[tempUnit].fromKelvin(1).toFixed(0)} {tempUnit}</span>
            <span>298 K</span>
            <span>{temperatureUnits[tempUnit].fromKelvin(3000).toFixed(0)} {tempUnit}</span>
          </div>
        </div>

        {/* Pressure */}
        <div className="lab-card-inner p-3.5">
          <div className="flex items-center justify-between mb-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Gauge className="w-4 h-4 text-sky-400" />
              Pressure
            </label>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-mono font-bold text-sky-300 tabular-nums-mono">
                {displayPressure < 10 ? displayPressure.toFixed(2) : displayPressure.toFixed(1)}
              </span>
              <select
                aria-label="Pressure unit"
                value={pressureUnit}
                onChange={(e) => setPressureUnit(e.target.value as PressureUnit)}
                className="bg-slate-900 border border-slate-700 rounded-md px-1.5 py-0.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
              >
                {Object.keys(pressureUnits).map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <input
            type="number"
            step="0.1"
            value={Number(displayPressure.toFixed(3))}
            onChange={(e) => handlePressureChange(e.target.value)}
            className="w-full lab-input py-1 px-2.5 text-xs font-mono mb-2"
          />
          <input
            type="range"
            min={pressureUnits[pressureUnit].fromAtm(0.01)}
            max={pressureUnits[pressureUnit].fromAtm(100)}
            step={pressureUnit === 'Pa' ? 1000 : 0.1}
            value={displayPressure}
            onChange={(e) => handlePressureChange(e.target.value)}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-500"
          />
        </div>

        {/* Volume */}
        <div className="lab-card-inner p-3.5">
          <div className="flex items-center justify-between mb-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Beaker className="w-4 h-4 text-emerald-400" />
              Vessel Volume
            </label>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-mono font-bold text-emerald-300 tabular-nums-mono">
                {displayVolume.toFixed(2)}
              </span>
              <select
                aria-label="Volume unit"
                value={volumeUnit}
                onChange={(e) => setVolumeUnit(e.target.value as VolumeUnit)}
                className="bg-slate-900 border border-slate-700 rounded-md px-1.5 py-0.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
              >
                {Object.keys(volumeUnits).map((key) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <input
            type="number"
            step="0.1"
            value={Number(displayVolume.toFixed(3))}
            onChange={(e) => handleVolumeChange(e.target.value)}
            className="w-full lab-input py-1 px-2.5 text-xs font-mono mb-2"
          />
          <input
            type="range"
            min={volumeUnits[volumeUnit].fromL(0.1)}
            max={volumeUnits[volumeUnit].fromL(25)}
            step={volumeUnit === 'mL' || volumeUnit === 'cm3' ? 50 : 0.1}
            value={Math.min(volumeUnits[volumeUnit].fromL(25), displayVolume)}
            onChange={(e) => handleVolumeChange(e.target.value)}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
          />
        </div>

        {/* Atmosphere */}
        <div className="lab-card-inner p-3.5">
          <div className="flex items-center justify-between mb-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <Wind className="w-4 h-4 text-violet-400" />
              Atmosphere
            </label>
            <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30">
              {atmInfo.badge}
            </span>
          </div>
          <select
            aria-label="Atmosphere"
            value={atmosphere}
            onChange={(e) => onAtmosphereChange(e.target.value)}
            className="w-full lab-input py-2 text-xs"
          >
            {atmosphereOptions.map((option) => (
              <option key={option} value={option}>
                {ATMOSPHERE_META[option]?.label ?? option}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-400 mt-1.5">{atmInfo.detail}</p>
        </div>
      </div>
    </div>
  );
}
