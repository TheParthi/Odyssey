string solve(string& method) {
    map<string, function<string()>> obj;
    string name = method;
    obj[name] = [name]() { return name; };
    string result = obj[name]();
    return result;
}
