string solve(vector<string>& words) {
    vector<string> sorted = words;
    sort(sorted.begin(), sorted.end());
    const string& first = sorted.front();
    const string& last = sorted.back();
    size_t k = 0;
    while (k < first.size() && k < last.size() && first[k] == last[k]) k++;
    return first.substr(0, k);
}
