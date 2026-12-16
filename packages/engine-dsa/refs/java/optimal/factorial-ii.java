import java.util.*;

class Solution {
    public long solve(int n) {
        long product = 1;
        for (int k = 2; k <= n; k++) product *= k;
        return product;
    }
}
