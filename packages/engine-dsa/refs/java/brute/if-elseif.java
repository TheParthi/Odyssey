import java.util.*;

class Solution {
    public String solve(int marks) {
        String grade = "";
        if (marks >= 90 && marks <= 100) grade = "Grade A";
        if (marks >= 70 && marks <= 89) grade = "Grade B";
        if (marks >= 50 && marks <= 69) grade = "Grade C";
        if (marks >= 35 && marks <= 49) grade = "Grade D";
        if (marks < 35) grade = "Fail";
        return grade;
    }
}
