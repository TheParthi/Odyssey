import java.util.*;

class Solution {
    public int[] solve(int a, int b) {
        int temp = a;
        a = b;
        b = temp;
        return new int[] { a, b };
    }
}
