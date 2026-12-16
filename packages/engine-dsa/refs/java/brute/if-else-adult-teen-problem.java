import java.util.*;

class Solution {
    public String solve(int age) {
        String label = "Teen";
        for (int year = 0; year <= age; year++) {
            if (year == 18) label = "Adult";
        }
        return label;
    }
}
