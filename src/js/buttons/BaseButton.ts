import type videojs from 'video.js';
import type { VideoJs } from '../../../@types/videojs';
import type { RemotePlaybackButtonConstructor } from './index';
import EVENTS from '../constants/events';
import { isPlayerWithRemotePlaybackPlugin } from '../RemotePlaybackPlugin';

// INTERFACES

export interface BaseButtonOptions extends videojs.ComponentOptions {
   addLabelToButton: boolean;
   label: string;
   disconnectLabel: string;
   screenReaderText: string;
}

// DEFAULTS

export const defaultButtonOptions: BaseButtonOptions = {
   addLabelToButton: true,
   label: 'Cast',
   disconnectLabel: 'Disconnect Cast',
   screenReaderText: 'Open Chromecast menu',
};

// CONSTANTS

const CSS_CLASSES = {
   BUTTON: 'vjs-remoteplayback-button',
   BUTTON_LARGE: 'vjs-remoteplayback-button-lg',
   BUTTON_LABEL: 'vjs-remoteplayback-button-label',
   CONNECTED: 'connected',
   CONNECTING: 'connecting',
   ICON_PLACEHOLDER: 'vjs-icon-placeholder',
   VJS_HIDDEN: 'vjs-hidden',
} as const;

/**
 * Factory function that creates a button constructor for a base button.
 */
export function createBaseButtonConstructor(videojs: VideoJs): RemotePlaybackButtonConstructor {
   const Button = videojs.getComponent('Button');

   return class extends Button {
      private readonly _options: BaseButtonOptions;
      private readonly _labelEl: HTMLSpanElement | undefined;

      private readonly _listeners = {
         [EVENTS.CONNECTING]: () => {
            this.removeClass(CSS_CLASSES.CONNECTED);
            this.addClass(CSS_CLASSES.CONNECTING);
            this._setLabel(this._options.label);
         },
         [EVENTS.CONNECTED]: () => {
            this.removeClass(CSS_CLASSES.CONNECTING);
            this.addClass(CSS_CLASSES.CONNECTED);
            this._setLabel(this._options.disconnectLabel);
         },
         [EVENTS.DISCONNECTED]: () => {
            this.removeClass(CSS_CLASSES.CONNECTING);
            this.removeClass(CSS_CLASSES.CONNECTED);
            this._setLabel(this._options.label);
         },
         [EVENTS.AVAILABLE]: () => {
            this.show();
         },
         [EVENTS.UNAVAILABLE]: () => {
            this.hide();
         },
      };

      public constructor(player: videojs.Player, options: Partial<BaseButtonOptions> = {}) {
         super(player, options);
         this._options = Object.assign({}, defaultButtonOptions, options);

         // Add label if configured to do so
         if (this._options.addLabelToButton) {
            this._labelEl = document.createElement('span');
            this._labelEl.classList.add(CSS_CLASSES.BUTTON_LABEL);
            this._labelEl.textContent = this.localize(this._options.label);
            this.el().appendChild(this._labelEl);
            this.el().classList.add(CSS_CLASSES.BUTTON_LARGE);
         } else {
            this.controlText(this._options.screenReaderText);
         }

         // Add event listeners
         Object.entries(this._listeners).forEach(([ event, listener ]) => {
            this.player().on(event, listener);
         });

         // If the button was created after the plugin was initialized and/or availability
         // has already been determined, we want to explicitly show the button. Otherwise,
         // the button will stay hidden until the next availability change event.
         if (isPlayerWithRemotePlaybackPlugin(player) && player.usingPlugin('remotePlayback')) {
            if (player.remotePlayback().strategy?.isAvailable) {
               this.show();
            }
         }
      }

      public buildCSSClass(): string {
         return `${CSS_CLASSES.BUTTON} ${CSS_CLASSES.VJS_HIDDEN} ${super.buildCSSClass()}`;
      }

      public handleClick(): void {
         this.player().trigger(EVENTS.PROMPT_REQUESTED);
      }

      public dispose(): void {
         Object.entries(this._listeners).forEach(([ event, listener ]) => {
            this.player().off(event, listener);
         });
         super.dispose();
      }

      private _setLabel(newLabel: string): void {
         if (this._labelEl) {
            this._labelEl.textContent = this.localize(newLabel);
         }
      }
   };
}
