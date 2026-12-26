module.exports = ({ config }) => {
  const webClientId = process.env.GOOGLE_WEB_CLIENT_ID?.trim() || undefined;
  const iosClientId = process.env.GOOGLE_IOS_CLIENT_ID?.trim() || undefined;

  const plugins = [...(config.plugins ?? [])];

  if (iosClientId) {
    const iosUrlScheme = iosClientId.startsWith('com.googleusercontent.apps.')
      ? iosClientId
      : `com.googleusercontent.apps.${iosClientId.replace(/\.apps\.googleusercontent\.com$/, '')}`;
    plugins.push([
      '@react-native-google-signin/google-signin',
      { iosUrlScheme },
    ]);
  }

  return {
    ...config,
    plugins,
    extra: {
      ...(config.extra ?? {}),
      googleDrive: {
        webClientId,
        iosClientId,
      },
    },
  };
};
