import java.util.*;

class Solution {
    public boolean solve(int n, int i) {
        int mask = 1 << i;
        return (n & mask) != 0;
    }
}
