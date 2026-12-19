import { verdict, type EnvState, type RiderState } from '../types';
import { frontLight } from './WYP-04';
import { rearLight } from './WYP-05';

export function lightsRequired(env: EnvState) {
  return (
    env.time !== 'day' ||
    env.visibilityLow ||
    env.weather === 'fog' ||
    env.weather === 'fog_dense' ||
    env.weather === 'rain_light' ||
    env.weather === 'rain_heavy'
  );
}

export class VisibilityDetector {
  private missing = false;
  private required?: boolean;
  private graceUntil = -Infinity;
  private praised = false;
  private frontWasOff?: boolean;
  private rearWasOff?: boolean;

  /** @param grace Reaction time after conditions change during the ride. */
  constructor(private readonly grace = 0) {}

  evaluate(rider: RiderState, at: number, env: EnvState) {
    const lights = rider.lights;
    const required = lightsRequired(env);
    // Dusk, fog or rain that begins during the ride leaves time to react.
    // Conditions present from the first step of the ride do not.
    if (required && this.required === false) this.graceUntil = at + this.grace;
    this.required = required;

    const frontWasOff = this.frontWasOff;
    const rearWasOff = this.rearWasOff;
    this.frontWasOff = lights && !lights.front;
    this.rearWasOff = lights && !lights.rear;
    if (!lights || rider.mode !== 'riding' || !required) {
      this.missing = false;
      return;
    }
    const { front, rear } = lights;
    if (front && rear) {
      this.missing = false;
      if (!this.praised && (frontWasOff || rearWasOff)) {
        this.praised = true;
        return frontWasOff && !rearWasOff
          ? frontLight(rider, at, true)
          : verdict('MSC-04', 'good', at, rider, { front, rear });
      }
    } else if (!this.missing && rider.speed > 0 && at >= this.graceUntil) {
      this.missing = true;
      if (!front && !rear)
        return verdict('MSC-04', 'minor', at, rider, { front, rear });
      return front ? rearLight(rider, at) : frontLight(rider, at, false);
    }
  }
}
