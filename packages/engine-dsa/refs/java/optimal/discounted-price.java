import java.util.*;

class Solution {
    public double solve(int P, int D) {
        long cents = (long) P * (100 - D);
        return cents / 100.0;
    }
}
