import java.util.*;

class Solution {
    public String solve(int year) {
        boolean leap = (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
        return leap ? "Yes" : "No";
    }
}
