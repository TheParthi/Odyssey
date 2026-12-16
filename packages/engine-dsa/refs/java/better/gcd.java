import java.util.*;

class Solution {
    public int solve(int n1, int n2) {
        int a = n1, b = n2;
        while (a != b) {
            if (a > b) a -= b;
            else b -= a;
        }
        return a;
    }
}
