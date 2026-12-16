import java.util.*;

class Solution {
    public boolean solve(int n) {
        int d = 0;
        for (int m = n; m > 0; m /= 10) d++;
        long sum = 0;
        for (int m = n; m > 0; m /= 10) {
            long p = 1;
            for (int i = 0; i < d; i++) p *= m % 10;
            sum += p;
        }
        return sum == n;
    }
}
