static int pkN, pkTarget, pkFull;
static vector<int> pkNums;
static vector<signed char> pkMemo;

static bool pkCan(int mask, int fill) {
    if (mask == pkFull) return true;
    if (pkMemo[mask] != -1) return pkMemo[mask];
    bool ok = false;
    for (int i = 0; i < pkN; i++) {
        if ((mask & (1 << i)) == 0 && fill + pkNums[i] <= pkTarget) {
            ok = pkCan(mask | (1 << i), (fill + pkNums[i]) % pkTarget);
            if (ok) break;
        }
    }
    pkMemo[mask] = ok;
    return ok;
}

bool solve(vector<int>& nums, int k) {
    int total = 0;
    for (int x : nums) total += x;
    if (total % k != 0) return false;
    pkNums = nums;
    pkTarget = total / k;
    pkN = nums.size();
    pkFull = (1 << pkN) - 1;
    pkMemo.assign(1 << pkN, -1);
    return pkCan(0, 0);
}
