export const bannerAdUnitId = 'test-banner-id';

export const AdEventType = {
  CLOSED: 'closed',
  LOADED: 'loaded',
  ERROR: 'error',
};

export const RewardedAdEventType = {
  LOADED: 'loaded',
  EARNED_REWARD: 'rewarded_earned_reward',
};

class DummyAd {
  loaded = true;
  private cooldownMs: number;
  private listeners: Map<string, Array<Function>> = new Map();

  constructor(cooldownMs = 0) {
    this.cooldownMs = cooldownMs;
  }

  load() {
    if (this.cooldownMs === 0) {
      this.loaded = true;
    }
  }

  show() {
    console.log('[Web Mock] Ad shown');
    if (this.cooldownMs > 0) {
      this.loaded = false;
      setTimeout(() => {
        this.loaded = true;
      }, this.cooldownMs);
    }
    setTimeout(() => {
      const earnedCallbacks = [
        ...(this.listeners.get('rewarded_earned_reward') || []),
        ...(this.listeners.get('rewarded_earned') || []),
      ];
      earnedCallbacks.forEach(cb => {
        try { cb({ type: 'rewarded', amount: 50 }); } catch (e) {}
      });

      const closedCallbacks = [
        ...(this.listeners.get('closed') || []),
        ...(this.listeners.get('ad_closed') || []),
      ];
      closedCallbacks.forEach(cb => {
        try { cb(); } catch (e) {}
      });
    }, 300);
  }

  addAdEventListener(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);

    return () => {
      const list = this.listeners.get(event);
      if (list) {
        this.listeners.set(event, list.filter(cb => cb !== callback));
      }
    };
  }
}

export const interstitial = new DummyAd(0);
export const rewarded = new DummyAd(30000);

export const loadAds = () => {
  interstitial.load();
  rewarded.load();
};

export const initializeAds = () => {};
