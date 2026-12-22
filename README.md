# Silvermine Video.js Remote Playback Plugin

## What

A [Video.js][videojs] plugin that enables remote playback capabilities for casting audio
and video content to Chromecast and AirPlay devices using
[Remote Playback API][remoteplaybackapi].

## Why

Modern users expect seamless media experiences across all their devices. Whether they're
watching on a laptop and want to cast to their TV via Chromecast or Google TV Streamer,
streaming from an iPhone to an Apple TV using AirPlay, or streaming audio to a wireless
speaker, remote playback has become an essential feature for audio/video applications.

While Video.js provides excellent video playback capabilities, it lacks built-in support
for casting to external devices. This plugin bridges that gap with the native
[Remote Playback API][remoteplaybackapi]. Whereas this API is not fully supported, it is
supported by Chrome and Edge on Android via casting, and Safari or [WebKit][webkit] on
both iOS and macOS via AirPlay. Optionally, this plugin supports using native AirPlay API
calls when on Safari or WebKit, which is guaranteed to be more compatible, although
support for Remote Playback API on Safari and WebKit by receiving devices is pretty good.

## Caveats

Notably lacking support for [Remote Playback API][remoteplaybackapi] currently is Chrome
for desktops (on both macOS and Windows). It *technically* supports the API, but never
reports any clients to cast to.

Firefox for desktops has not supported video streaming in the past, and it still does not
in the case of Remote Playback API.

Since Firefox and Chrome for iOS both technically use WebKit under the hood, these
browsers support Remote Playback API via AirPlay on iOS.

## How do I use it?

The `@silvermine/videojs-remoteplayback` plugin provides JavaScript and CSS assets. It
provides AirPlay/casting icons embedded in the CSS.

### Building Locally

   1. Clone this repository and run `npm install`.
   2. Run `npm run dev`, to test the plugin against the sample app instance in the
      `examples` folder.
   3. Build the plugin into a `dist` folder with `npm run build`.

### Building in your own project

Install it with `npm install @silvermine/videojs-remoteplayback`. Ensure its peer
dependencies are installed, namely, [Video.js][videojs]. Configure it according to the
configuration instructions below.

If you're using TypeScript, also install `@types/video.js`, since Video.js 7 does not ship
its own type declarations. This is listed as an optional peer dependency since not all
projects use TypeScript. You can add it with `npm install --save-dev @types/video.js` (or
an equivalent command for your package manager).

To use the CSS used by the plugin, be sure to import it into your project like this:

```js
import '@silvermine/videojs-remoteplayback/styles.css';
```

### Using a forked video.js build

This plugin expects a `video.js` implementation that is compatible with Video.js >=7.3.0
and <8.0.0. If desired, this could be a forked version of video.js.

The plugin will use the instance of video.js that you pass into `initializePlugin`.

If your fork is imported using the module specifier `video.js`, you can install
`@types/video.js` and use those declarations, provided the fork's API remains compatible.
If the fork uses a different module specifier and does not provide its own declarations,
you can add a declaration file that aliases it to the Video.js types, like this:

```ts
declare module 'your-forked-video.js' {
   import videojs from 'video.js';
   export = videojs;
}
```

### Initializing the plugin (full examples)

With typical ESM, your initialization of the plugin may look something like the example
below. Remember, if you're using TypeScript, install `@types/video.js` alongside
`video.js`, as described above.

```ts
import videojs from 'video.js';
import initializePlugin, { isPlayerWithRemotePlaybackPlugin } from '@silvermine/videojs-remoteplayback';
import 'video.js/dist/video-js.css';
import '@silvermine/videojs-remoteplayback/styles.css';

initializePlugin(videojs);

const player = videojs('your-video-name');

if (isPlayerWithRemotePlaybackPlugin(player)) {
   player.remotePlayback();
} else {
   videojs.log.error('Failed to startup Remote Playback plugin.');
}
```

Using UMD, your initialization of the plugin may have these script tags at the bottom of
your HTML:

```html
<link
   rel="stylesheet"
   href="https://cdn.jsdelivr.net/npm/video.js@7.21.7/dist/video-js.min.css"
   integrity="sha384-m/+gruJNOZgxOA44GgPxiXxSBPKfJTu36EVTc8fYIVPKd6V8pBhUoCHx/Zl71xQL"
   crossorigin="anonymous" />
<script
   src="https://cdn.jsdelivr.net/npm/video.js@7.21.7/dist/video.min.js"
   integrity="sha384-Y3EQVQUuP3pM9Mj1YjwJhLxImXD5UIFtZVttZR+PnnpTUsGwZ95wwEq818s1Yc68"
   crossorigin="anonymous">
</script>
<script src="path/to/videojs-remoteplayback.umd.js"></script>
<link rel="stylesheet" href="path/to/videojs-remoteplayback.css">
<script>
   VideoJsRemotePlayback.default(videojs);
   const player = videojs('remoteplayback-test-player');
   player.remotePlayback();
</script>
```

### Configuration

Once the plugin has been loaded and registered, add it to your Video.js player using
Video.js' plugin configuration option (see "[Setting up a Plugin][videojs-plugin-setup]"
on the Video.js docs). Use these options to configure the plugin:

   * **`plugins.remotePlayback.addButtonToControlBar`**: A `boolean` that indicates
     whether the button is added to the Video.js control bar.
     Default: `true`.
   * **`plugins.remotePlayback.preferNativeAirPlay`**: A `boolean` that will use native
     AirPlay APIs when AirPlay is available, instead of Remote Playback API.
     Default: `false`.
   * **`plugins.remotePlayback.logLevel`**: A Video.js log level for this plugin's own
     logger: `all`, `off`, `debug`, `info`, `warn`, or `error`. This is independent of the
     global Video.js log level. Default: `error`.
   * **`plugins.remotePlayback.addLabelToButton`**: A `boolean` that indicates whether to
     add a text label next to the button icon.
     Default: `true`.
   * **`plugins.remotePlayback.label`**: A `string` of the label text to use. For default
     Remote Playback implementation, it is "Cast". If AirPlay is detected, it is
     "AirPlay". This label is shown while disconnected and while connecting. If you
     customize this label, it will use the same label for any instance. So, if you want
     different behavior based on presence of AirPlay or not, you will need to handle that
     logic.
   * **`plugins.remotePlayback.disconnectLabel`**: A `string` of the visible label to show
     while connected. The default is "Disconnect Cast" for Remote Playback and "AirPlay"
     for AirPlay.
   * **`plugins.remotePlayback.screenReaderText`**: A `string` for the button's accessible
     control text. This is used when `addLabelToButton` is `false`. The default is
     "Open Chromecast menu" for Remote Playback and "Start AirPlay" for AirPlay.

The `label`, `disconnectLabel`, and `screenReaderText` strings are all passed through
Video.js localization. When using Video.js language data, they can be localization keys as
well as plain text: with no matching key, Video.js returns the original string. Note that
you should set both `label` and `disconnectLabel` if you don't want their defaults.

The button starts hidden and appears only when remote playback availability is confirmed.
If the browser cannot monitor availability, the button remains hidden.

## How do I contribute?

We genuinely appreciate external contributions. See [our extensive
documentation][contributing] on how to contribute.

## License

This software is released under the MIT license. See [the license file](LICENSE) for
more details.

[contributing]: https://github.com/silvermine/silvermine-info#contributing
[remoteplaybackapi]: https://developer.mozilla.org/en-US/docs/Web/API/Remote_Playback_API
[videojs-plugin-setup]: https://legacy.videojs.org/guides/plugins/#setting-up-a-plugin
[webkit]: https://webkit.org
[videojs]: https://videojs.org
