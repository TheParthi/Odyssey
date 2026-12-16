string solve(vector<string>& words) {
    const string& first = words[0];
    for (int k = 0; k < (int)first.size(); k++)
        for (const string& w : words)
            if (k >= (int)w.size() || w[k] != first[k]) return first.substr(0, k);
    return first;
}
