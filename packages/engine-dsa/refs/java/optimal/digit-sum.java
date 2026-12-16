import java.util.*;

class Solution {
    public int solve(int N) {
        int n = N, sum = 0;
        while (n > 0) { sum += n % 10; n /= 10; }
        return sum;
    }
}
