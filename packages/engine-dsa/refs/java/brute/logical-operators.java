import java.util.*;

class Solution {
    public int solve(int a, int b, String op) {
        int x = 0;
        if (a != 0) x = 1;
        int y = 0;
        if (b != 0) y = 1;
        int result = 0;
        if (op.equals("&&")) {
            if (x == 1 && y == 1) result = 1;
        } else {
            if (x == 1 || y == 1) result = 1;
        }
        return result;
    }
}
