export const material3Sources = Object.freeze({
  spec: Object.freeze({
    kind: 'normative-text',
    name: 'Material Design 3',
    origin: 'https://m3.material.io',
    retrievedAt: '2026-12-05',
    pages: Object.freeze({
      colorOverview: 'https://m3.material.io/styles/color/system',
      colorRoles: 'https://m3.material.io/styles/color/roles',
      typographyOverview: 'https://m3.material.io/styles/typography/overview',
      typographyTokens: 'https://m3.material.io/styles/typography/tokens',
      shapeOverview: 'https://m3.material.io/styles/shape/overview',
      motionOverview: 'https://m3.material.io/styles/motion/overview',
      elevationOverview: 'https://m3.material.io/styles/elevation/overview',
      statesOverview: 'https://m3.material.io/foundations/interaction/states/overview',
      buttonsOverview: 'https://m3.material.io/components/buttons/overview',
      buttonsSpecs: 'https://m3.material.io/components/buttons/specs',
    }),
  }),
  figma: Object.freeze({
    kind: 'design-reference',
    name: 'Material 3 Design Kit',
    libraryKey: 'lk-5a31d104cabc6a74d4edf6425e7bc6575e9c0f18cda7efb746193aef4d915b077d115c985e6cf49d36d97d455a17d5127a2cbbfbc618b8a70a38669dccb61462',
    version: '1.25',
    releasedAt: '2026-05-19',
    components: Object.freeze({
      button: Object.freeze({
        filled: 'ab924dce8b851fd820bd0d56da24a9c489311ae6',
        elevated: '83034000281dcf9f147679e07ef11d2b65e311dc',
        filledTonal: 'bc43537f1f7aec7e0c159679f9a721e7aab9f100',
        outlined: 'dd2040219668454df5aa170434636aa823624c1a',
        text: 'c94bd76a8dbf75d7885f3015ad8474d898fca25b',
      }),
    }),
  }),
  compose: Object.freeze({
    kind: 'implementation-reference',
    name: 'AndroidX Compose Material3',
    repository: 'androidx/androidx',
    revision: '059f5aff7b57aa6dc164065e53c55934bec4ee22',
    revisionAt: '2026-09-10T23:49:53Z',
    tokenRoot: 'compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens',
    freshness: Object.freeze({
      ref: 'androidx-main',
      scopes: Object.freeze([
        Object.freeze({ id: 'core', path: 'compose/material3/material3' }),
        Object.freeze({ id: 'ripple', path: 'compose/material3/material3-ripple' }),
        Object.freeze({ id: 'adaptive', path: 'compose/material3/adaptive' }),
        Object.freeze({
          id: 'adaptive-navigation-suite',
          path: 'compose/material3/material3-adaptive-navigation-suite',
        }),
      ]),
    }),
  }),
  materialWeb: Object.freeze({
    kind: 'implementation-reference',
    name: 'Material Web',
    repository: 'material-components/material-web',
    revision: 'cac97678831d48d4eb4a606ca50f92673a1dc20c',
    revisionAt: '2026-08-21T19:30:42Z',
    tokenRoot: 'tokens',
    latestGeneratedRoot: 'tokens/versions/latest/sass',
    latestGeneratedVersion: '34.0.21',
    publicAdapterVersion: 'v0.192',
    freshness: Object.freeze({
      ref: 'main',
      scopes: Object.freeze([Object.freeze({ id: 'tokens', path: 'tokens' })]),
    }),
  }),
  materialWebRuntime: Object.freeze({
    kind: 'implementation-reference',
    name: 'Material Web runtime',
    repository: 'material-components/material-web',
    revision: '7513f667486a2d37e089779d10ada87f6516e1ec',
    revisionAt: '2026-12-03T18:43:36Z',
    freshness: Object.freeze({
      ref: 'main',
      scopes: Object.freeze([
        Object.freeze({ id: 'labs', path: 'labs/gb' }),
        Object.freeze({ id: 'ripple', path: 'ripple' }),
      ]),
    }),
  }),
  materialColorUtilities: Object.freeze({
    kind: 'implementation-reference',
    name: 'Material Color Utilities TypeScript',
    repository: 'material-foundation/material-color-utilities',
    revision: 'fac5217ed82f8e9674d4b23e590afd33862fcd2b',
    revisionAt: '2026-12-01T00:38:07Z',
    packageName: '@material/material-color-utilities',
    packageVersion: '0.4.0',
    freshness: Object.freeze({
      ref: 'main',
      scopes: Object.freeze([Object.freeze({ id: 'typescript', path: 'typescript' })]),
    }),
  }),
  materialComponentsAndroid: Object.freeze({
    kind: 'implementation-reference',
    name: 'Material Components Android',
    repository: 'material-components/material-components-android',
    revision: 'ac7e18efeefb331850c561faf9ab8bf81d27ba68',
    revisionAt: '2026-06-22T20:08:47Z',
    tokenFile: 'lib/java/com/google/android/material/typography/res/values/tokens.xml',
    generatedVersion: '34.0.0',
  }),
  flutter: Object.freeze({
    kind: 'implementation-reference',
    name: 'Flutter Material',
    repository: 'flutter/flutter',
    revision: '4ebf37fe7df0a130ba5bee17315b98f905c10b34',
    revisionAt: '2026-08-22T20:55:48Z',
    tokenFile: 'packages/flutter/lib/src/material/typography.dart',
    generatedFrom: 'Material Design token database',
  }),
});

export function sourceFreshness(source) {
  const raw = source.revisionAt ?? source.releasedAt ?? source.retrievedAt;
  return raw == null ? null : Date.parse(raw);
}
