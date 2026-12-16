import java.util.*;

class Solution {
    public double solve(int[] arr) {
        int n = arr.length;
        int lo = (n - 1) >> 1, hi = n >> 1;
        long a = 0, b = 0;
        for (int i = 0; i < n; i++) {
            int less = 0, same = 0;
            for (int j = 0; j < n; j++) {
                if (arr[j] < arr[i]) less++;
                if (arr[j] == arr[i]) same++;
            }
            if (less <= lo && lo < less + same) a = arr[i];
            if (less <= hi && hi < less + same) b = arr[i];
        }
        return (a + b) / 2.0;
    }
}
