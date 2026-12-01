import approvedLayout from '../public/data/world-editor-layout.json';
import { parseEditorLayout, serializeEditorLayout, validateEditorLayout } from '../src/game/systems/worldEditorModel';

describe('Sprint 031 canonical world layout', () => {
  it('loads the published world without dropping sections and supports the F2 JSON round trip', () => {
    const layout = validateEditorLayout(approvedLayout);
    expect(layout).toEqual(approvedLayout);
    expect(layout!.objects.length).toBeGreaterThan(0);
    expect(parseEditorLayout(serializeEditorLayout(layout!))).toEqual(layout);
  });
});
