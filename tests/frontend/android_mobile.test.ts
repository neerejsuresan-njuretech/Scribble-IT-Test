import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const ANDROID_ROOT = path.join(REPO_ROOT, 'mobile', 'android');

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'android') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

test('SCRIBBLE-IT Android native project preserves canonical identity, official icons, and zero DOM contamination', () => {
  const appConfig = fs.readFileSync(path.join(ANDROID_ROOT, 'app.config.ts'), 'utf8');
  const pkgJson = JSON.parse(fs.readFileSync(path.join(ANDROID_ROOT, 'package.json'), 'utf8'));

  assert.equal(pkgJson.name, 'scribble-it-android');
  assert.equal(pkgJson.version, '1.0.0');
  assert.equal(pkgJson.dependencies['expo-asset'], '~11.0.5');
  assert.equal(pkgJson.dependencies['query-string'], '^7.1.3');
  assert.equal(pkgJson.dependencies['react-native'], '0.76.9');
  assert.equal(pkgJson.dependencies['expo-font'], '~13.0.4');
  assert.equal(pkgJson.dependencies['@expo/vector-icons'], '~14.0.4');
  assert.match(appConfig, /package:\s*'in\.njuretech\.scribbleit'/);
  assert.match(appConfig, /scheme:\s*'scribbleit'/);
  assert.match(appConfig, /backgroundColor:\s*'#0B1F3B'/);
  assert.match(appConfig, /configureAndroidBackup:\s*false/);
  assert.doesNotMatch(appConfig, /react-native-webview/, 'Must be a genuine native app, never wrapped WebView');

  // Verify official icons copied cleanly into mobile/android/assets
  assert.equal(fs.existsSync(path.join(ANDROID_ROOT, 'assets', 'icon.png')), true);
  assert.equal(fs.existsSync(path.join(ANDROID_ROOT, 'assets', 'adaptive-icon.png')), true);
  assert.equal(
    fs.existsSync(path.join(ANDROID_ROOT, 'assets', 'android-res', 'mipmap-xxxhdpi', 'ic_launcher.png')),
    true
  );

  // Scan all mobile/android TypeScript files for prohibited DOM / WebView imports or hardcoded secrets
  const tsFiles = walkFiles(ANDROID_ROOT).filter(f => /\.(ts|tsx)$/.test(f));
  assert.ok(tsFiles.length >= 12);

  for (const file of tsFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(content, /from\s+['"]react-dom['"]/, `${file} must not import react-dom`);
    assert.doesNotMatch(content, /window\.localStorage/, `${file} must use expo-secure-store, not localStorage`);
    assert.doesNotMatch(content, /react-native-webview/, `${file} must not use WebView wrapper`);
    assert.doesNotMatch(content, /GEMINI_API_KEY|JWT_SECRET_KEY/, `${file} must never contain backend secrets`);
  }
});

test('Android build script, CI workflow, and deploy-pages integration follow safe DevSecOps practices', () => {
  const buildSh = fs.readFileSync(path.join(REPO_ROOT, 'scripts', 'build-android-release.sh'), 'utf8');
  const ciYaml = fs.readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'android-mobile-ci.yml'), 'utf8');
  const deployPagesYaml = fs.readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'deploy-pages.yml'), 'utf8');

  assert.match(buildSh, /in\.njuretech\.scribbleit/);
  assert.match(buildSh, /assembleDebug assembleRelease bundleRelease/);
  assert.match(buildSh, /SHA256SUMS-android\.txt/);

  assert.match(ciYaml, /name:\s*Build & Verify Android Application/);
  assert.match(ciYaml, /java-version:\s*"17"/);
  assert.match(ciYaml, /android-actions\/setup-android@v4/);
  assert.match(ciYaml, /cmdline-tools;latest/);
  assert.match(ciYaml, /platforms;android-35/);
  assert.match(ciYaml, /build-tools;35\.0\.0/);
  assert.doesNotMatch(
    ciYaml,
    /sdkmanager\s+['"]?tools\b|\bpackages:.*\btools\b(?!-)/,
    'Deprecated Android SDK "tools" package must never be installed'
  );
  assert.match(ciYaml, /scripts\/build-android-release\.sh/);
  assert.doesNotMatch(
    ciYaml,
    /^\s*if:.*secrets\./m,
    'GitHub Actions prohibits referencing secrets inside if: expressions'
  );

  assert.match(deployPagesYaml, /Build & Verify Android Application/);
  assert.match(deployPagesYaml, /VITE_ANDROID_APK_URL=/);
  assert.match(deployPagesYaml, /VITE_ANDROID_APK_SHA256=/);
});
