import java.util.*;

class Solution {
    public int[] solve(int A, int B) {
        A = A + B;
        B = A - B;
        A = A - B;
        return new int[] { A, B };
    }
}
