import java.util.*;

class Solution {
    public int solve(int n) {
        int product = 1;
        for (int k = 2; k <= n; k++) product *= k;
        return product;
    }
}
