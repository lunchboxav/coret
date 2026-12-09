import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_SHARE_IMAGES } from '../limits';
import { canShareFiles, download, fileName, fitsOnePost, share, toFiles } from './share';

const png = (label: string) => new Blob([label], { type: 'image/png' });

function fakeNavigator(overrides: Partial<Navigator>): Navigator {
  return overrides as Navigator;
}

describe('fileName', () => {
  it('pads to two digits', () => {
    expect(fileName(0, 1)).toBe('coret-01.png');
    expect(fileName(8, 20)).toBe('coret-09.png');
    expect(fileName(19, 20)).toBe('coret-20.png');
    expect(fileName(20, 21)).toBe('coret-21.png');
  });

  it('pads to three digits from 100 files, so names still sort in page order', () => {
    expect(fileName(0, 120)).toBe('coret-001.png');
    expect(fileName(119, 120)).toBe('coret-120.png');
  });
});

describe('toFiles', () => {
  it('keeps page order and names each file', async () => {
    const files = toFiles([png('a'), png('b'), png('c')]);
    expect(files.map((f) => f.name)).toEqual(['coret-01.png', 'coret-02.png', 'coret-03.png']);
    expect(files.every((f) => f.type === 'image/png')).toBe(true);
    expect(await files[1].text()).toBe('b');
  });
});

describe('fitsOnePost', () => {
  it('allows 1 to MAX_SHARE_IMAGES pages', () => {
    expect(fitsOnePost(0)).toBe(false);
    expect(fitsOnePost(1)).toBe(true);
    expect(fitsOnePost(MAX_SHARE_IMAGES)).toBe(true);
    expect(fitsOnePost(MAX_SHARE_IMAGES + 1)).toBe(false);
  });
});

describe('canShareFiles', () => {
  it('is true when the browser can share a PNG file', () => {
    const canShare = vi.fn(() => true);
    expect(canShareFiles(fakeNavigator({ share: vi.fn(), canShare }))).toBe(true);
    const [data] = canShare.mock.calls[0] as unknown as [ShareData];
    expect(data.files?.[0].type).toBe('image/png');
  });

  it('is false without canShare, without share, when canShare says no, or when it throws', () => {
    expect(canShareFiles(fakeNavigator({ share: vi.fn() }))).toBe(false);
    expect(canShareFiles(fakeNavigator({ canShare: () => true }))).toBe(false);
    expect(canShareFiles(fakeNavigator({ share: vi.fn(), canShare: () => false }))).toBe(false);
    expect(
      canShareFiles(
        fakeNavigator({
          share: vi.fn(),
          canShare: () => {
            throw new TypeError('nope');
          },
        }),
      ),
    ).toBe(false);
  });
});

describe('share', () => {
  it('shares every image as a named file, in page order', async () => {
    const sharer = vi.fn(async (data?: ShareData) => {
      void data;
    });
    const outcome = await share([png('1'), png('2')], fakeNavigator({ share: sharer }));
    expect(outcome).toBe('shared');
    expect(sharer.mock.calls[0][0]?.files?.map((f) => f.name)).toEqual([
      'coret-01.png',
      'coret-02.png',
    ]);
  });

  it('calls navigator.share before its first await, so the tap still counts', () => {
    const sharer = vi.fn(() => new Promise<void>(() => undefined));
    void share([png('1')], fakeNavigator({ share: sharer }));
    expect(sharer).toHaveBeenCalledTimes(1);
  });

  it('treats a cancelled share sheet as cancelled, not an error', async () => {
    const sharer = vi.fn(() => Promise.reject(new DOMException('cancelled', 'AbortError')));
    await expect(share([png('1')], fakeNavigator({ share: sharer }))).resolves.toBe('cancelled');
  });

  it('rejects on any other failure', async () => {
    const sharer = vi.fn(() => Promise.reject(new DOMException('no', 'NotAllowedError')));
    await expect(share([png('1')], fakeNavigator({ share: sharer }))).rejects.toThrow('no');
  });
});

describe('download', () => {
  afterEach(() => vi.restoreAllMocks());

  it('clicks one named link per image in order, removes each, and revokes every URL', async () => {
    const clicked: string[] = [];
    const removed: string[] = [];
    const doc = {
      body: { append: vi.fn() },
      createElement: () => {
        const link = {
          href: '',
          download: '',
          hidden: false,
          click: () => clicked.push(link.download),
          remove: () => removed.push(link.download),
        };
        return link;
      },
    } as unknown as Document;
    const revoke = vi.spyOn(URL, 'revokeObjectURL');

    await download([png('1'), png('2'), png('3')], doc, 0);

    expect(clicked).toEqual(['coret-01.png', 'coret-02.png', 'coret-03.png']);
    expect(removed).toEqual(clicked);
    expect(revoke).toHaveBeenCalledTimes(3);
  });
});
