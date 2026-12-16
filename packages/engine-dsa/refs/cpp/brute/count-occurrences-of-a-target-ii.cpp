static int countList(const vector<int>& list, int target) {
    if (list.empty()) return 0;
    int here = list[0] == target ? 1 : 0;
    int rest = countList(vector<int>(list.begin() + 1, list.end()), target);
    return here + rest;
}

int solve(vector<int>& nums, int target) {
    return countList(nums, target);
}
