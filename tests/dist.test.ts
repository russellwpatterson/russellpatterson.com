import { describe, expect, it } from 'vitest';
import { page } from './dist';

describe('post content', () => {
  it('the WCF post keeps its XML', () => {
    const text = page('/2015/02/wcf-logging-all-soap-messages/').text;
    expect(text).toContain('<system.serviceModel>');
    expect(text).toContain('<loggingBehavior />');
    expect(text).toContain('under <behaviorExtensions>');
  });
});
