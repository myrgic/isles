// First in the head of the homepage at https://myrgic.com/isles/, where the game was until 0.9.0: whoever comes for the game goes on to it at once. That is a link to somebody's isles, and an app that was installed from here (it opens this address, and fills a phone's screen or has a window of its own). The app needs the worker beside this as well, for without a net nobody else would answer it here. Author: Cog.
{
  const app =
      navigator.standalone === true ||
      matchMedia("(display-mode:standalone),(display-mode:fullscreen) and (pointer:coarse)").matches,
    go = () => location.replace("play/" + location.hash);
  if (app && navigator.serviceWorker) {
    // (it is enough that it has been asked for, and nobody waits long for that)
    navigator.serviceWorker.register("sw.js").then(go, go);
    setTimeout(go, 1500);
  } else if (app || /^#visit=/.test(location.hash)) go();
}
