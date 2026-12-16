import java.util.*;

class Solution {
    public int solve(int low, int high) {
        long sum = 0;
        for (long i = low; i <= high; i++) sum += i;
        return (int) sum;
    }
}
