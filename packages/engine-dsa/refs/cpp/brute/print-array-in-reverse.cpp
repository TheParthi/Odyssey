static string showList(const vector<int>& list) {
    if (list.size() == 1) return to_string(list[0]);
    int last = list.back();
    string rest = showList(vector<int>(list.begin(), list.end() - 1));
    return to_string(last) + " " + rest;
}

string solve(vector<int>& nums) {
    return showList(nums);
}
