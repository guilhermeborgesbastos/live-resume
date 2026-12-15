// CloudFront Function (runtime cloudfront-js-2.0, viewer request) for both distributions.
// It routes like docker/nginx.conf: /en and /pt redirect to /en/ and /pt/, an extension-less
// path under a locale (/pt/, /pt/assistant) is that locale's index.html, and files pass through,
// so a missing asset still gets the distribution's error response. Before that, a request to the
// www. host is redirected to the same address on the bare domain, so each page has one address
// (the canonical one in its <head> and in sitemap.xml). Setup: DEPLOYMENT.md.
function handler(event) {
  var request = event.request;
  var uri = request.uri;

  var host = request.headers.host && request.headers.host.value;
  if (host && /^www\./i.test(host)) {
    return {
      statusCode: 301,
      statusDescription: "Moved Permanently",
      headers: { location: { value: "https://" + host.slice(4) + uri + queryString(request.querystring) } }
    };
  }

  var bare = /^\/(en|pt)$/.exec(uri);
  if (bare) {
    return {
      statusCode: 301,
      statusDescription: "Moved Permanently",
      headers: { location: { value: "/" + bare[1] + "/" } }
    };
  }

  var route = /^\/(en|pt)\/(.*)$/.exec(uri);
  if (route && !/\.[A-Za-z0-9]+$/.test(route[2])) {
    request.uri = "/" + route[1] + "/index.html";
  }
  return request;
}

// The request's query string as it arrived ("?a=1&b=2", or "" when there is none).
function queryString(query) {
  var parts = [];
  for (var name in query) {
    var entry = query[name];
    var values = entry.multiValue ? entry.multiValue : [entry];
    for (var i = 0; i < values.length; i++) {
      parts.push(values[i].value === "" ? name : name + "=" + values[i].value);
    }
  }
  return parts.length ? "?" + parts.join("&") : "";
}
