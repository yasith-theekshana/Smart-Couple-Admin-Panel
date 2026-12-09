import { describe, expect, it } from 'vitest';
import { releaseError } from './settings';

const release = {
  latest_version:'1.10.0', latest_build:30, minimum_version:'1.2.0', minimum_build:10,
  apk_url:'https://example.invalid/smartcouple.apk', released_on:'2026-12-03',
  notes_fr:'', notes_en:'', update_required:false, support_email:'help@example.invalid',
  support_url:null, support_phone:null,
};

describe('APK release settings', () => {
  it('compares dotted versions numerically and validates Android build order', () => {
    expect(releaseError(release)).toBeUndefined();
    expect(releaseError({...release,minimum_version:'1.11.0'})).toBe('invalidRelease');
    expect(releaseError({...release,minimum_build:31})).toBe('invalidRelease');
  });
  it('rejects insecure and credential-bearing APK links', () => {
    expect(releaseError({...release,apk_url:'http://example.invalid/app.apk'})).toBe('httpsOnly');
    expect(releaseError({...release,apk_url:'https://user:password@example.invalid/app.apk'})).toBe('httpsOnly');
  });
});
