bool solve(vector<string>& numbers) {
    vector<string> sorted(numbers);
    sort(sorted.begin(), sorted.end());
    for (size_t i = 0; i + 1 < sorted.size(); i++)
        if (sorted[i + 1].size() >= sorted[i].size() && sorted[i + 1].compare(0, sorted[i].size(), sorted[i]) == 0) return false;
    return true;
}
