string solve(vector<string>& kinds) {
    string out;
    for (size_t i = 0; i < kinds.size(); i++) {
        const string& tag = kinds[i];
        if (i > 0) out += '\n';
        if (tag == "Derived") out += "Derived show() ran";
        else out += "Base show() ran";
    }
    return out;
}
