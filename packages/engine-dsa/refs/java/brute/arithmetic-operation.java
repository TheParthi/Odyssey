import java.util.*;

class Solution {
    public int solve(int a, int b, String op) {
        int result = 0;
        if (op.equals("+")) result = a + b;
        if (op.equals("-")) result = a - b;
        if (op.equals("*")) result = a * b;
        if (op.equals("/")) result = a / b;
        if (op.equals("%")) result = a % b;
        return result;
    }
}
