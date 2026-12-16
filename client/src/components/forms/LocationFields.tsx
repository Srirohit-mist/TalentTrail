import React, { useState } from 'react';
import { InputField } from '@/components/ui/Primitives';
import { INDIA_STATES, canonicalCity, citiesForState, findState } from '@/lib/indiaLocations';
import { cn } from '@/lib/utils';

/** Sentinel used in the city <select> to reveal a free-text field. */
const OTHER_CITY = '__other_city__';

interface LocationFieldsProps {
  stateValue: string;
  cityValue: string;
  onChange: (next: { state: string; city: string }) => void;
  /** "compact" is used inside the login/register card, "default" in full-width forms. */
  variant?: 'default' | 'compact';
  className?: string;
}

/**
 * Linked State → City picker.
 *
 * The city list is always rebuilt from the selected state, so a pair that does
 * not exist (Telangana + Bengaluru) can never be chosen or saved. Towns that are
 * not listed can still be entered via "Other city / town", which stays inside
 * the selected state.
 */
export const LocationFields: React.FC<LocationFieldsProps> = ({
  stateValue,
  cityValue,
  onChange,
  variant = 'default',
  className,
}) => {
  const matchedState = findState(stateValue) ?? '';
  const cities = citiesForState(matchedState);
  const matchedCity = canonicalCity(matchedState, cityValue);

  // A saved / typed city that is not in the list is treated as a custom town.
  const [customCity, setCustomCity] = useState(Boolean(cityValue) && !matchedCity);
  const isOther = customCity || (Boolean(cityValue) && !matchedCity);

  const handleStateChange = (nextState: string) => {
    const nextCities = citiesForState(nextState);
    const keepCity = nextCities.includes(cityValue) ? cityValue : '';
    setCustomCity(false);
    onChange({ state: nextState, city: keepCity });
  };

  const handleCityChange = (nextCity: string) => {
    if (nextCity === OTHER_CITY) {
      setCustomCity(true);
      onChange({ state: matchedState, city: '' });
      return;
    }
    setCustomCity(false);
    onChange({ state: matchedState, city: nextCity });
  };

  const labelClass = 'block font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500';
  const selectClass = 'select-control w-full rounded-[14px] px-3.5 py-2.5 text-sm';
  const gridClass =
    variant === 'compact' ? 'grid grid-cols-2 gap-2.5' : 'grid grid-cols-1 sm:grid-cols-2 gap-3.5';

  return (
    <div className={cn(gridClass, className)}>
      <div className="space-y-1.5">
        <label className={labelClass} htmlFor="location-state">
          State / UT
        </label>
        <select
          id="location-state"
          value={matchedState}
          onChange={(e) => handleStateChange(e.target.value)}
          className={selectClass}
        >
          <option value="">Select state</option>
          {INDIA_STATES.map((entry) => (
            <option key={entry.state} value={entry.state}>
              {entry.state}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label className={labelClass} htmlFor="location-city">
          City / Town
        </label>
        <select
          id="location-city"
          value={isOther ? OTHER_CITY : matchedCity ?? ''}
          onChange={(e) => handleCityChange(e.target.value)}
          className={selectClass}
          disabled={!matchedState}
        >
          <option value="">
            {matchedState ? 'Select city' : 'Select a state first'}
          </option>
          {cities.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
          {matchedState && <option value={OTHER_CITY}>Other city / town…</option>}
        </select>
      </div>

      {isOther && (
        <div className="space-y-1.5 sm:col-span-2">
          <InputField
            label="City / Town name"
            value={cityValue}
            onChange={(e) => onChange({ state: matchedState, city: e.target.value })}
            placeholder={matchedState ? `Your town in ${matchedState}` : 'Pick a state first'}
            disabled={!matchedState}
          />
        </div>
      )}
    </div>
  );
};
