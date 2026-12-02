/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7e5eb42b'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "screenshot-phone-2.png",
    "revision": "7bc37a44766bb3dcd65e21c86ec5eddb"
  }, {
    "url": "screenshot-phone-1.png",
    "revision": "7bc37a44766bb3dcd65e21c86ec5eddb"
  }, {
    "url": "screenshot-mobile.png",
    "revision": "065b31e3245d52ea3ef48cb11e131654"
  }, {
    "url": "screenshot-desktop.png",
    "revision": "97ac6e4ffd5102f8711a2120bc254694"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "0fd049581a891a0fb15c1ede30a747d3"
  }, {
    "url": "pwa-512x512.png",
    "revision": "5ea0b7f7b8d9a861a251d25e314f7327"
  }, {
    "url": "pwa-192x192.png",
    "revision": "412468a581aa574ca34cfd5e785f46e4"
  }, {
    "url": "phone-screen-2-1080x1920.png",
    "revision": "5cbb8c7d184c94a3863125fb8a7d428e"
  }, {
    "url": "phone-screen-1-1080x1920.png",
    "revision": "5cbb8c7d184c94a3863125fb8a7d428e"
  }, {
    "url": "manifest.json",
    "revision": "55f653b5dee4b7809e05f43c4819e154"
  }, {
    "url": "index.html",
    "revision": "752cf432d3b7d644cbfef38f707014cc"
  }, {
    "url": "icon.svg",
    "revision": "16008fb232126c09b640d28b2d3b1b98"
  }, {
    "url": "icon-512.png",
    "revision": "5ea0b7f7b8d9a861a251d25e314f7327"
  }, {
    "url": "icon-192.png",
    "revision": "412468a581aa574ca34cfd5e785f46e4"
  }, {
    "url": "feature-graphic-1024x500.png",
    "revision": "677f95ea7915805bbed82c5295d3dd64"
  }, {
    "url": "favicon.ico",
    "revision": "5ea0b7f7b8d9a861a251d25e314f7327"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "ec72e3074cb4f30e081dcebc446c684b"
  }, {
    "url": "assets/eFOBdcUf.js",
    "revision": null
  }, {
    "url": "assets/LDg4oXaa.css",
    "revision": null
  }, {
    "url": "assets/Dsv6_vUP.js",
    "revision": null
  }, {
    "url": "assets/DVcIiech.js",
    "revision": null
  }, {
    "url": "assets/DTreLjUH.js",
    "revision": null
  }, {
    "url": "assets/BQ8JkP71.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "ec72e3074cb4f30e081dcebc446c684b"
  }, {
    "url": "icon-192.png",
    "revision": "412468a581aa574ca34cfd5e785f46e4"
  }, {
    "url": "icon-512.png",
    "revision": "5ea0b7f7b8d9a861a251d25e314f7327"
  }, {
    "url": "icon.svg",
    "revision": "16008fb232126c09b640d28b2d3b1b98"
  }, {
    "url": "manifest.json",
    "revision": "55f653b5dee4b7809e05f43c4819e154"
  }, {
    "url": "manifest.webmanifest",
    "revision": "070d8f1400423e440edbdeda6d77be15"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//, /^\/\.well-known\//, /^\/firebase-messaging-sw\.js$/, /^\/firebase-cloud-messaging-push-scope\//]
  }));

}));
