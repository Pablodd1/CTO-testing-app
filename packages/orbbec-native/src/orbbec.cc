#include <napi.h>

Napi::String GetVersion(const Napi::CallbackInfo& info) {
  Napi::Env env = info.Env();
  return Napi::String::New(env, "1.0.0-placeholder");
}

Napi::Object Init(Napi::Env env, Napi::Object exports) {
  exports.Set(Napi::HandleScope(env), "getVersion", Napi::Function::New(env, GetVersion));
  return exports;
}

NODE_API_MODULE(orbbec, Init)
