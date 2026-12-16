import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int lo = 0, hi = arr.length - 1, ans = -1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (arr[mid] < mid) lo = mid + 1;
            else { if (arr[mid] == mid) ans = mid; hi = mid - 1; }
        }
        return ans;
    }
}
