static int occurrences(const int pick[5], int value) {
    int k = 0;
    for (int t = 0; t < 5; t++) {
        if (pick[t] == value) {
            k++;
        }
    }
    return k;
}

int solve(vector<int>& nums) {
    int n = nums.size();
    long long count = 0;
    for (int a = 0; a < n; a++) {
        for (int b = a + 1; b < n; b++) {
            for (int c = b + 1; c < n; c++) {
                for (int d = c + 1; d < n; d++) {
                    for (int e = d + 1; e < n; e++) {
                        int pick[5] = {nums[a], nums[b], nums[c], nums[d], nums[e]};
                        int mid = pick[2];
                        int midCount = occurrences(pick, mid);
                        bool rival = false;
                        for (int t = 0; t < 5; t++) {
                            if (pick[t] != mid && occurrences(pick, pick[t]) >= midCount) {
                                rival = true;
                                break;
                            }
                        }
                        if (!rival) {
                            count++;
                        }
                    }
                }
            }
        }
    }
    return (int)(count % 1000000007LL);
}
