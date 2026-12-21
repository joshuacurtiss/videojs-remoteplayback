import { beforeEach, describe, expect, it, vi } from 'vitest';
import { compile } from 'sass';
import './mocks/video-js-mock';
import videojs from 'video.js';
import type { MockButton } from './mocks/video-js-mock';
import type { VideoJsPlayer } from '../@types/videojs';
import EVENTS from '../src/js/constants/events';
import { createButtonConstructor, createAirPlayButtonConstructor, createBaseButtonConstructor } from '../src/js/buttons';
import { checkClientSupportWithAirPlay } from '../src/js/lib/check-client-support';

vi.mock('../src/js/lib/check-client-support', () => {
   return {
      checkClientSupportWithAirPlay: vi.fn(),
   };
});

const BaseButton = createBaseButtonConstructor(videojs),
      AirPlayButton = createAirPlayButtonConstructor(videojs);

interface ListenerMap {
   [event: string]: () => void;
}

interface TestContext {
   player: VideoJsPlayer & {
      on: ReturnType<typeof vi.fn>;
      off: ReturnType<typeof vi.fn>;
      tech: ReturnType<typeof vi.fn<() => { el: ReturnType<typeof vi.fn> }>>;
      trigger: ReturnType<typeof vi.fn>;
      usingPlugin: ReturnType<typeof vi.fn>;
      remotePlayback: ReturnType<typeof vi.fn>;
   };
   listeners: ListenerMap;
   pluginError: ReturnType<typeof vi.fn>;
}

function createContext(): TestContext {
   const listeners: ListenerMap = {},
         pluginError = vi.fn(),
         on = vi.fn((event: string, listener: () => void) => { listeners[event] = listener; }),
         off = vi.fn(),
         trigger = vi.fn(),
         usingPlugin = vi.fn().mockReturnValue(true),
         remotePlayback = vi.fn().mockReturnValue({ log: { error: pluginError } });

   const player = {
      on,
      off,
      tech: vi.fn().mockReturnValue({ el: vi.fn() }),
      usingPlugin,
      remotePlayback,
      trigger,
   } as TestContext['player'];

   return {
      player,
      listeners,
      pluginError,
   };
}

describe('Button Constructors', () => {
   beforeEach(() => {
      vi.clearAllMocks();
   });

   it('provides BaseButton when AirPlay is unavailable', () => {
      vi.mocked(checkClientSupportWithAirPlay).mockReturnValue(false);

      const Button = createButtonConstructor(videojs),
            { player } = createContext(),
            button = new Button(player);

      expect(button.buildCSSClass()).not.toContain('airplay');
   });

   it('provides AirPlayButton when AirPlay is available', () => {
      vi.mocked(checkClientSupportWithAirPlay).mockReturnValue(true);

      const Button = createButtonConstructor(videojs),
            { player } = createContext(),
            button = new Button(player);

      expect(button.buildCSSClass()).toContain('airplay');
   });
});

describe('BaseButton', () => {
   beforeEach(() => {
      vi.clearAllMocks();
   });

   it('registers listeners and appends a label by default', () => {
      const { player } = createContext(),
            button = new BaseButton(player, { label: 'AirPlay' }),
            label = button.el().querySelector('.vjs-remoteplayback-button-label');

      expect(player.on).toHaveBeenCalledTimes(5);
      expect(player.on).toHaveBeenCalledWith(EVENTS.CONNECTING, expect.any(Function));
      expect(player.on).toHaveBeenCalledWith(EVENTS.CONNECTED, expect.any(Function));
      expect(player.on).toHaveBeenCalledWith(EVENTS.DISCONNECTED, expect.any(Function));
      expect(player.on).toHaveBeenCalledWith(EVENTS.AVAILABLE, expect.any(Function));
      expect(player.on).toHaveBeenCalledWith(EVENTS.UNAVAILABLE, expect.any(Function));

      expect(button.el().classList.contains('vjs-remoteplayback-button-lg')).toBe(true);
      expect(label?.textContent).toBe('AirPlay');
   });

   it('uses controlText when label rendering is disabled', () => {
      const { player, listeners } = createContext(),
            button = new BaseButton(player, { addLabelToButton: false });

      expect((button as unknown as MockButton)._controlText).toBe('Open Chromecast menu');
      expect(button.el().querySelector('.vjs-remoteplayback-button-label')).toBeNull();

      listeners[EVENTS.CONNECTED]?.();
      expect((button as unknown as MockButton)._controlText).toBe('Open Chromecast menu');

      listeners[EVENTS.DISCONNECTED]?.();
      expect((button as unknown as MockButton)._controlText).toBe('Open Chromecast menu');
   });

   it('uses custom screen-reader text instead of the label when label rendering is disabled', () => {
      const { player } = createContext();

      const button = new BaseButton(player, {
         addLabelToButton: false,
         label: 'Cast',
         screenReaderText: 'Choose a device',
      });

      expect((button as unknown as MockButton)._controlText).toBe('Choose a device');
      expect(button.el().querySelector('.vjs-remoteplayback-button-label')).toBeNull();
   });

   it('updates the visible label based on the connection state', () => {
      const { player, listeners } = createContext(),
            button = new BaseButton(player, { label: 'Cast', disconnectLabel: 'Disconnect casting' }),
            label = button.el().querySelector('.vjs-remoteplayback-button-label');

      listeners[EVENTS.CONNECTED]?.();
      expect(label?.textContent).toBe('Disconnect casting');

      listeners[EVENTS.CONNECTING]?.();
      expect(label?.textContent).toBe('Cast');

      listeners[EVENTS.CONNECTED]?.();
      expect(label?.textContent).toBe('Disconnect casting');

      listeners[EVENTS.DISCONNECTED]?.();
      expect(label?.textContent).toBe('Cast');
   });

   it('stays hidden without initializing a plugin that is not in use', () => {
      const { player } = createContext();

      Object.assign(player, { ready: vi.fn(), currentTime: vi.fn(), play: vi.fn(), pause: vi.fn() });
      player.usingPlugin.mockReturnValue(false);
      const button = new BaseButton(player);

      expect(button.el().classList.contains('vjs-hidden')).toBe(true);
      expect(player.remotePlayback).not.toHaveBeenCalled();
   });

   it('reacts to player events with expected class and visibility changes', () => {
      const { player, listeners } = createContext(),
            button = new BaseButton(player);

      const showSpy = vi.spyOn(button, 'show'),
            hideSpy = vi.spyOn(button, 'hide');

      listeners[EVENTS.CONNECTING]?.();
      expect(button.el().classList.contains('connecting')).toBe(true);
      expect(button.el().classList.contains('connected')).toBe(false);

      listeners[EVENTS.CONNECTED]?.();
      expect(button.el().classList.contains('connecting')).toBe(false);
      expect(button.el().classList.contains('connected')).toBe(true);

      listeners[EVENTS.DISCONNECTED]?.();
      expect(button.el().classList.contains('connecting')).toBe(false);
      expect(button.el().classList.contains('connected')).toBe(false);

      listeners[EVENTS.AVAILABLE]?.();
      listeners[EVENTS.UNAVAILABLE]?.();

      expect(showSpy).toHaveBeenCalledTimes(1);
      expect(hideSpy).toHaveBeenCalledTimes(1);
   });

   it('adds vjs-hidden class on UNAVAILABLE and removes it on AVAILABLE', () => {
      const { player, listeners } = createContext(),
            button = new BaseButton(player);

      listeners[EVENTS.UNAVAILABLE]?.();
      expect(button.el().classList.contains('vjs-hidden')).toBe(true);

      listeners[EVENTS.AVAILABLE]?.();
      expect(button.el().classList.contains('vjs-hidden')).toBe(false);
   });

   it.each([ true, false ])('renders visibility changes with addLabelToButton=%s', (addLabelToButton) => {
      const { player, listeners } = createContext(),
            button = new BaseButton(player, { addLabelToButton }),
            styles = document.createElement('style');

      styles.textContent = `.vjs-hidden { display: none !important; }\n${compile('src/styles/buttons.scss').css}`;
      document.head.appendChild(styles);
      document.body.appendChild(button.el());

      try {
         expect(getComputedStyle(button.el()).display).toBe('none');

         listeners[EVENTS.AVAILABLE]?.();
         expect(getComputedStyle(button.el()).display).toBe('flex');

         listeners[EVENTS.UNAVAILABLE]?.();
         expect(getComputedStyle(button.el()).display).toBe('none');
      } finally {
         button.el().remove();
         styles.remove();
      }
   });

   it('buildCSSClass prepends the component class', () => {
      const { player } = createContext(),
            button = new BaseButton(player),
            classes = button.buildCSSClass();

      expect(classes).toContain('vjs-remoteplayback-button');
      expect(classes).toContain('vjs-control');
   });

   it('handleClick emits a remote playback intent', () => {
      const { player } = createContext(),
            mockEvent = {} as videojs.EventTarget.Event,
            button = new BaseButton(player);

      button.handleClick(mockEvent);
      expect(player.trigger).toHaveBeenCalledTimes(1);
      expect(player.trigger).toHaveBeenCalledWith(EVENTS.PROMPT_REQUESTED);
   });

   it('dispose removes all listeners and calls super.dispose', () => {
      const { player, listeners } = createContext(),
            button = new BaseButton(player);

      button.dispose();

      expect(player.off).toHaveBeenCalledTimes(5);
      expect(player.off).toHaveBeenCalledWith(EVENTS.CONNECTING, listeners[EVENTS.CONNECTING]);
      expect(player.off).toHaveBeenCalledWith(EVENTS.CONNECTED, listeners[EVENTS.CONNECTED]);
      expect(player.off).toHaveBeenCalledWith(EVENTS.DISCONNECTED, listeners[EVENTS.DISCONNECTED]);
      expect(player.off).toHaveBeenCalledWith(EVENTS.AVAILABLE, listeners[EVENTS.AVAILABLE]);
      expect(player.off).toHaveBeenCalledWith(EVENTS.UNAVAILABLE, listeners[EVENTS.UNAVAILABLE]);
      expect((button as unknown as MockButton)._superDisposed).toBe(true);
   });
});

describe('AirPlayButton', () => {
   beforeEach(() => {
      vi.clearAllMocks();
   });

   it('uses AirPlay defaults and prepends its CSS class', () => {
      const { player } = createContext(),
            button = new AirPlayButton(player),
            label = button.el().querySelector('.vjs-remoteplayback-button-label'),
            classes = button.buildCSSClass();

      expect(label?.textContent).toBe('AirPlay');
      expect(button.el().classList.contains('vjs-remoteplayback-button-lg')).toBe(true);
      expect(classes).toContain('airplay');
      expect(classes).toContain('vjs-remoteplayback-button');
   });

   it('uses the default AirPlay disconnect label when connected', () => {
      const { player, listeners } = createContext(),
            button = new AirPlayButton(player, { label: 'Start casting' }),
            label = button.el().querySelector('.vjs-remoteplayback-button-label');

      expect(label?.textContent).toBe('Start casting');

      listeners[EVENTS.CONNECTED]?.();
      expect(label?.textContent).toBe('AirPlay');
   });

   it('uses the default AirPlay screen-reader text when the label is disabled', () => {
      const { player } = createContext(),
            button = new AirPlayButton(player, { addLabelToButton: false });

      expect(button.el().querySelector('.vjs-remoteplayback-button-label')).toBeNull();
      expect((button as unknown as MockButton)._controlText).toBe('Start AirPlay');
   });
});
