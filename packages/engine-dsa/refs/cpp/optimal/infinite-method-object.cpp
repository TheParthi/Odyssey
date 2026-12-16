string solve(string& method) {
    unordered_map<string, function<string()>> obj;
    string name = method;
    obj[name] = [name]() { return name; };
    return obj[name]();
}
