import java.util.*;

class Solution {
    public int solve(int n1, int n2) {
        int a = n1, b = n2;
        while (b != 0) {
            int r = a % b;
            a = b;
            b = r;
        }
        return (int) ((long) (n1 / a) * n2);
    }
}
