static int findAt(const vector<int>& a, int v) {
    for (int i = 0; i < (int)a.size(); i++) if (a[i] == v) return i;
    return -1;
}

static int countMoves(const vector<int>& nums, int s) {
    int n = (int)nums.size();
    vector<int> arr = nums;
    int home = (n - s) % n;
    int moves = 0;
    int hole = findAt(arr, 0);
    int j = 0;
    while (j < n) {
        if (hole != home) {
            int want = (hole + s) % n;
            int from = findAt(arr, want);
            arr[hole] = want;
            arr[from] = 0;
            hole = from;
            moves++;
        } else if (arr[j] != (j + s) % n) {
            arr[hole] = arr[j];
            arr[j] = 0;
            hole = j;
            moves++;
        } else {
            j++;
        }
    }
    return moves;
}

int solve(vector<int>& nums) {
    return min(countMoves(nums, 0), countMoves(nums, 1));
}
